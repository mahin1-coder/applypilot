import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock pdf-parse and mammoth
vi.mock('pdf-parse', () => ({
  default: vi.fn().mockResolvedValue({ text: 'Mocked PDF text content' }),
}))

vi.mock('mammoth', () => ({
  extractRawText: vi.fn().mockResolvedValue({ value: 'Mocked DOCX text content' }),
}))

// Mock OpenAI
vi.mock('@/lib/openai', () => ({
  openai: {
    chat: {
      completions: {
        create: vi.fn().mockResolvedValue({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  fullName: 'Alex Chen',
                  email: 'alex@example.com',
                  phone: '555-1234',
                  location: 'San Francisco, CA',
                  education: [
                    {
                      institution: 'UC Berkeley',
                      degree: 'BS Computer Science',
                      startDate: 'Aug 2021',
                      endDate: 'May 2025',
                      gpa: '3.8',
                    },
                  ],
                  experience: [
                    {
                      company: 'Stripe',
                      role: 'Software Engineering Intern',
                      startDate: 'Jun 2023',
                      endDate: 'Aug 2023',
                      bullets: ['Built fraud detection dashboard', 'Improved throughput by 35%'],
                    },
                  ],
                  projects: [],
                  skills: [{ category: 'Languages', items: ['Python', 'TypeScript'] }],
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

import { extractTextFromBuffer, parseResumeWithAI } from '@/services/resume-parser'

describe('extractTextFromBuffer', () => {
  it('extracts text from a PDF buffer', async () => {
    const buf = Buffer.from('fake-pdf')
    const result = await extractTextFromBuffer(buf, 'application/pdf')
    expect(result).toContain('Mocked PDF text content')
  })

  it('extracts text from a DOCX buffer', async () => {
    const buf = Buffer.from('fake-docx')
    const result = await extractTextFromBuffer(
      buf,
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    )
    expect(result).toContain('Mocked DOCX text content')
  })

  it('returns plain text as-is for text/plain', async () => {
    const buf = Buffer.from('Hello world resume text')
    const result = await extractTextFromBuffer(buf, 'text/plain')
    expect(result).toBe('Hello world resume text')
  })

  it('throws on unsupported MIME type', async () => {
    const buf = Buffer.from('data')
    await expect(extractTextFromBuffer(buf, 'image/png')).rejects.toThrow()
  })
})

describe('parseResumeWithAI', () => {
  it('returns a parsed profile from resume text', async () => {
    const result = await parseResumeWithAI('Alex Chen\nalex@example.com\nUC Berkeley BS CS')
    expect(result).not.toBeNull()
    expect(result?.fullName).toBe('Alex Chen')
    expect(result?.email).toBe('alex@example.com')
    expect(result?.education).toHaveLength(1)
    expect(result?.education[0].institution).toBe('UC Berkeley')
  })

  it('returns null on malformed JSON from AI', async () => {
    const { openai } = await import('@/lib/openai')
    vi.mocked(openai.chat.completions.create).mockResolvedValueOnce({
      choices: [{ message: { content: 'not valid json {{{}' } }],
    } as any)

    const result = await parseResumeWithAI('some resume text')
    expect(result).toBeNull()
  })
})
