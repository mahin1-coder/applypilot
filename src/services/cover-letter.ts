import { openai, MODEL } from '@/lib/openai'
import { COVER_LETTER_SYSTEM } from '@/prompts/cover-letter'
import type { ParsedProfile } from '@/types'

export async function generateCoverLetter(
  profile: ParsedProfile,
  jobTitle: string,
  jobCompany: string,
  jobDescription: string,
  recruiterName?: string
): Promise<string> {
  const userMsg = `
Candidate Name: ${profile.name ?? 'The candidate'}
Candidate Background (JSON):
${JSON.stringify(
  {
    education: profile.education,
    experience: profile.experience,
    projects: profile.projects,
    skills: profile.skills,
  },
  null,
  2
)}

Target Role: ${jobTitle}
Company: ${jobCompany}
${recruiterName ? `Recruiter/Hiring Manager: ${recruiterName}` : ''}

Job Description:
${jobDescription}

Write the cover letter now.`

  const completion = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: COVER_LETTER_SYSTEM },
      { role: 'user', content: userMsg },
    ],
    temperature: 0.6,
    max_tokens: 600,
  })

  return completion.choices[0].message.content?.trim() ?? ''
}
