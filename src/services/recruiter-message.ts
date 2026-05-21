import { openai, MODEL } from '@/lib/openai'
import { RECRUITER_MESSAGE_SYSTEM } from '@/prompts/recruiter-message'
import type { ParsedProfile } from '@/types'

export async function generateRecruiterMessage(
  profile: ParsedProfile,
  jobTitle: string,
  jobCompany: string,
  recruiterName?: string,
  recruiterTitle?: string,
  platform: 'linkedin' | 'email' | 'handshake' = 'linkedin'
): Promise<string> {
  const userMsg = `
Candidate: ${profile.name ?? 'The candidate'}
Platform: ${platform}
${recruiterName ? `Recipient Name: ${recruiterName}` : 'No recruiter name available'}
${recruiterTitle ? `Recipient Title: ${recruiterTitle}` : ''}

Target Role: ${jobTitle} at ${jobCompany}

Candidate's top relevant experience (briefly):
${profile.experience
  .slice(0, 2)
  .map((e) => `- ${e.title} at ${e.company}`)
  .join('\n')}

Candidate's key skills:
${profile.skills
  .flatMap((sg) => sg.items)
  .slice(0, 8)
  .join(', ')}

Write the outreach message.`

  const completion = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: RECRUITER_MESSAGE_SYSTEM },
      { role: 'user', content: userMsg },
    ],
    temperature: 0.5,
    max_tokens: 200,
  })

  return completion.choices[0].message.content?.trim() ?? ''
}
