import { describe, it, expect, vi } from 'vitest'

vi.mock('@/lib/openai', () => ({
  openai: {
    chat: {
      completions: {
        create: vi.fn().mockResolvedValue({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  total: 82,
                  breakdown: {
                    skills: { score: 34, max: 40, notes: 'Strong Python/TypeScript match' },
                    experience: { score: 20, max: 25, notes: 'Relevant internship' },
                    education: { score: 13, max: 15, notes: 'CS degree, top university' },
                    location: { score: 10, max: 10, notes: 'SF-based, same city' },
                    workAuthorization: { score: 5, max: 10, notes: 'Assumed authorized' },
                  },
                  summary: 'Strong match — highlight Python and distributed systems experience.',
                  missingSkills: ['Kubernetes', 'Terraform'],
                }),
              },
            },
          ],
        }),
      },
    },
  },
  MODEL: 'gpt-4o',
}))

vi.mock('@/lib/prisma', () => ({
  prisma: {
    jobPosting: {
      update: vi.fn().mockResolvedValue({}),
    },
  },
}))

import { scoreJobMatch } from '@/services/match-score'

const MOCK_PROFILE = {
  fullName: 'Alex Chen',
  email: 'alex@example.com',
  education: [{ institution: 'UC Berkeley', degree: 'BS CS', startDate: 'Aug 2021', endDate: 'May 2025', gpa: '3.8', field: 'Computer Science' }],
  experience: [
    {
      company: 'Stripe',
      role: 'SWE Intern',
      startDate: 'Jun 2023',
      endDate: 'Aug 2023',
      bullets: ['Built fraud detection dashboard'],
    },
  ],
  projects: [],
  skills: [
    { category: 'Languages', items: ['Python', 'TypeScript'] },
    { category: 'Frameworks', items: ['React', 'Next.js'] },
  ],
}

const MOCK_JOB = {
  id: 'job-1',
  title: 'Software Engineer Intern',
  company: 'Acme Corp',
  description: 'Looking for a Python/TypeScript engineer with React experience.',
  skills: ['Python', 'TypeScript', 'React'],
  preferredSkills: ['Kubernetes'],
  location: 'San Francisco, CA',
  remote: false,
}

describe('scoreJobMatch', () => {
  it('returns a score between 0 and 100', async () => {
    const result = await scoreJobMatch(MOCK_PROFILE as any, MOCK_JOB as any)
    expect(result.score).toBeGreaterThanOrEqual(0)
    expect(result.score).toBeLessThanOrEqual(100)
  })

  it('returns breakdown with all rubric categories', async () => {
    const result = await scoreJobMatch(MOCK_PROFILE as any, MOCK_JOB as any)
    expect(result.details).toHaveProperty('skills')
    expect(result.details).toHaveProperty('experience')
    expect(result.details).toHaveProperty('education')
  })

  it('includes missingSkills array', async () => {
    const result = await scoreJobMatch(MOCK_PROFILE as any, MOCK_JOB as any)
    expect(Array.isArray(result.missingSkills)).toBe(true)
  })

  it('returns score of 82 for mocked response', async () => {
    const result = await scoreJobMatch(MOCK_PROFILE as any, MOCK_JOB as any)
    expect(result.score).toBe(82)
  })
})
