import axios from 'axios'
import { openai, MODEL } from '@/lib/openai'
import { JOB_PARSE_SYSTEM } from '@/prompts/job-parse'
import type { JobFilters } from '@/types'

interface AdzunaJob {
  id: string
  title: string
  company: { display_name: string }
  location: { display_name: string }
  description: string
  redirect_url: string
  salary_min?: number
  salary_max?: number
  created: string
  contract_type?: string
}

interface ParsedJobListing {
  title: string
  company: string
  location?: string
  locationType?: string
  jobType?: string
  description: string
  requiredSkills: string[]
  preferredSkills: string[]
  qualifications: string[]
  recruiterName?: string
  recruiterTitle?: string
  applicationUrl?: string
  source: string
  salary?: string
  postedAt?: string
}

export async function searchAdzuna(
  query: string,
  filters: JobFilters,
  page = 1,
  resultsPerPage = 20
): Promise<ParsedJobListing[]> {
  const appId = process.env.ADZUNA_APP_ID
  const apiKey = process.env.ADZUNA_API_KEY

  if (!appId || !apiKey) {
    console.warn('Adzuna API keys not configured — skipping job search')
    return []
  }

  const params: Record<string, string | number> = {
    app_id: appId,
    app_key: apiKey,
    results_per_page: resultsPerPage,
    page,
    what: query,
    content_type: 'application/json',
  }

  if (filters.location) params.where = filters.location
  if (filters.locationType === 'remote') params.title_only = 'remote'

  const url = `https://api.adzuna.com/v1/api/jobs/us/search/${page}`

  const response = await axios.get<{ results: AdzunaJob[] }>(url, { params, timeout: 10_000 })
  const jobs = response.data.results ?? []

  return jobs.map((job) => ({
    title: job.title,
    company: job.company.display_name,
    location: job.location.display_name,
    description: job.description,
    applicationUrl: job.redirect_url,
    source: 'adzuna',
    salary:
      job.salary_min && job.salary_max
        ? `$${job.salary_min.toLocaleString()}–$${job.salary_max.toLocaleString()}`
        : undefined,
    postedAt: job.created,
    requiredSkills: [],
    preferredSkills: [],
    qualifications: [],
    jobType: job.contract_type === 'permanent' ? 'full-time' : job.contract_type ?? undefined,
  }))
}

export async function parseJobUrl(url: string): Promise<ParsedJobListing | null> {
  try {
    // Fetch page HTML (best-effort — many career sites block scraping)
    const response = await axios.get<string>(url, {
      timeout: 10_000,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; ApplyPilot/1.0; +https://applypilot.dev)',
      },
    })

    const html = response.data as string
    // Strip HTML tags to get readable text
    const text = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim()
      .slice(0, 8000) // Limit to avoid token overflow

    return parseJobText(text, url)
  } catch (err) {
    console.error('Failed to fetch job URL:', err)
    return null
  }
}

export async function parseJobText(
  text: string,
  sourceUrl?: string
): Promise<ParsedJobListing> {
  const completion = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: JOB_PARSE_SYSTEM },
      { role: 'user', content: `Parse this job posting:\n\n${text}` },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.1,
    max_tokens: 1500,
  })

  const content = completion.choices[0].message.content
  if (!content) throw new Error('No response from job parser')

  const parsed = JSON.parse(content) as ParsedJobListing
  if (sourceUrl) parsed.applicationUrl = sourceUrl
  parsed.source = 'manual'

  return parsed
}
