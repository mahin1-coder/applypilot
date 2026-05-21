import pdfParse from 'pdf-parse'
import mammoth from 'mammoth'
import { openai, MODEL } from '@/lib/openai'
import { RESUME_PARSE_SYSTEM } from '@/prompts/resume-parse'
import type { ParsedProfile } from '@/types'

export async function extractTextFromBuffer(
  buffer: Buffer,
  mimeType: string
): Promise<string> {
  if (mimeType === 'application/pdf') {
    const data = await pdfParse(buffer)
    return data.text.trim()
  }

  if (
    mimeType ===
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    mimeType === 'application/msword'
  ) {
    const result = await mammoth.extractRawText({ buffer })
    return result.value.trim()
  }

  // Plain text or LaTeX
  return buffer.toString('utf-8').trim()
}

export async function parseResumeWithAI(rawText: string): Promise<ParsedProfile> {
  if (!rawText || rawText.length < 50) {
    throw new Error('Resume text is too short or empty')
  }

  const completion = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: RESUME_PARSE_SYSTEM },
      {
        role: 'user',
        content: `Parse this resume into the required JSON format:\n\n${rawText}`,
      },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.1,
    max_tokens: 3000,
  })

  const content = completion.choices[0].message.content
  if (!content) throw new Error('No response from AI parser')

  return JSON.parse(content) as ParsedProfile
}
