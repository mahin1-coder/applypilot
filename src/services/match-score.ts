import { openai, MODEL } from '@/lib/openai'
import { MATCH_SCORE_SYSTEM } from '@/prompts/match-score'
import type { ParsedProfile, MatchDetails } from '@/types'

export async function scoreJobMatch(
  profile: ParsedProfile,
  jobTitle: string,
  jobCompany: string,
  jobDescription: string,
  requiredSkills: string[],
  preferredSkills: string[],
  jobType?: string,
  locationType?: string
): Promise<MatchDetails> {
  const userMsg = `
Job Title: ${jobTitle}
Company: ${jobCompany}
Job Type: ${jobType ?? 'unknown'}
Location Type: ${locationType ?? 'unknown'}
Required Skills: ${requiredSkills.join(', ')}
Preferred Skills: ${preferredSkills.join(', ')}

Job Description:
${jobDescription}

Candidate Profile:
${JSON.stringify(
  {
    workAuthorization: profile.workAuthorization,
    sponsorshipNeeded: profile.sponsorshipNeeded,
    education: profile.education,
    experience: profile.experience,
    projects: profile.projects,
    skills: profile.skills,
  },
  null,
  2
)}

Score this match.`

  const completion = await openai.chat.completions.create({
    model: MODEL,
    messages: [
      { role: 'system', content: MATCH_SCORE_SYSTEM },
      { role: 'user', content: userMsg },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.1,
    max_tokens: 800,
  })

  const content = completion.choices[0].message.content
  if (!content) throw new Error('No response from match scorer')

  return JSON.parse(content) as MatchDetails
}
