import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { z } from 'zod'
import { searchAdzuna, parseJobUrl, parseJobText } from '@/services/job-fetcher'
import { prisma } from '@/lib/prisma'

const searchSchema = z.object({
  query: z.string().min(1),
  location: z.string().optional(),
  locationType: z.enum(['remote', 'hybrid', 'on-site', '']).optional(),
  jobType: z.enum(['internship', 'full-time', 'part-time', 'contract', '']).optional(),
  page: z.number().int().min(1).default(1),
})

const importSchema = z.object({
  url: z.string().url().optional(),
  text: z.string().min(50).optional(),
})

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const mode = searchParams.get('mode') ?? 'search'

  if (mode === 'import') {
    // Import a single job from URL or pasted text
    try {
      const body = await req.json()
      const { url, text } = importSchema.parse(body)

      let parsed = null
      if (url) {
        parsed = await parseJobUrl(url)
      } else if (text) {
        parsed = await parseJobText(text, undefined)
      }

      if (!parsed) {
        return NextResponse.json({ error: 'Could not parse job posting' }, { status: 422 })
      }

      const job = await prisma.jobPosting.create({
        data: {
          userId: session.user.id,
          title: parsed.title,
          company: parsed.company,
          location: parsed.location,
          locationType: parsed.locationType,
          jobType: parsed.jobType,
          description: parsed.description,
          requiredSkills: parsed.requiredSkills,
          preferredSkills: parsed.preferredSkills,
          qualifications: parsed.qualifications,
          recruiterName: parsed.recruiterName,
          recruiterTitle: parsed.recruiterTitle,
          applicationUrl: parsed.applicationUrl ?? url,
          source: parsed.source ?? 'manual',
          salary: parsed.salary,
          postedAt: parsed.postedAt ? new Date(parsed.postedAt) : undefined,
        },
      })

      return NextResponse.json({ job }, { status: 201 })
    } catch (err) {
      if (err instanceof z.ZodError) {
        return NextResponse.json({ error: err.errors }, { status: 422 })
      }
      return NextResponse.json({ error: 'Server error' }, { status: 500 })
    }
  }

  // Search mode — search Adzuna
  try {
    const body = await req.json()
    const { query, location, locationType, jobType, page } = searchSchema.parse(body)

    const results = await searchAdzuna(
      query,
      { location, locationType: locationType || undefined, jobType: jobType || undefined },
      page
    )

    return NextResponse.json({ results, query, page })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 422 })
    }
    return NextResponse.json({ error: 'Job search failed' }, { status: 500 })
  }
}
