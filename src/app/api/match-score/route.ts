import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { scoreJobMatch } from '@/services/match-score'
import type { ParsedProfile } from '@/types'

const schema = z.object({ jobId: z.string() })

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const { jobId } = schema.parse(await req.json())

    const [job, profile] = await Promise.all([
      prisma.jobPosting.findFirst({ where: { id: jobId, userId: session.user.id } }),
      prisma.userProfile.findUnique({ where: { userId: session.user.id } }),
    ])

    if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 })
    if (!profile) {
      return NextResponse.json({ error: 'Profile not found. Upload your resume first.' }, { status: 422 })
    }

    const parsedProfile: ParsedProfile = {
      workAuthorization: profile.workAuthorization,
      sponsorshipNeeded: profile.sponsorshipNeeded,
      education: profile.education as ParsedProfile['education'],
      experience: profile.experience as ParsedProfile['experience'],
      projects: profile.projects as ParsedProfile['projects'],
      skills: profile.skills as ParsedProfile['skills'],
    }

    const details = await scoreJobMatch(
      parsedProfile,
      job.title,
      job.company,
      job.description,
      job.requiredSkills as string[],
      job.preferredSkills as string[],
      job.jobType ?? undefined,
      job.locationType ?? undefined
    )

    // Persist score
    await prisma.jobPosting.update({
      where: { id: jobId },
      data: { matchScore: details.score, matchDetails: details },
    })

    return NextResponse.json({ score: details.score, details })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 422 })
    }
    console.error('Match score error:', err)
    return NextResponse.json({ error: 'Failed to score match' }, { status: 500 })
  }
}
