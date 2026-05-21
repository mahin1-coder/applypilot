import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { generateCoverLetter } from '@/services/cover-letter'
import type { ParsedProfile } from '@/types'

const schema = z.object({
  jobId: z.string(),
  applicationId: z.string().optional(),
})

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const { jobId, applicationId } = schema.parse(body)

    const [profile, job] = await Promise.all([
      prisma.userProfile.findUnique({ where: { userId: session.user.id } }),
      prisma.jobPosting.findFirst({ where: { id: jobId, userId: session.user.id } }),
    ])

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found. Upload your resume first.' }, { status: 422 })
    }
    if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 })

    const parsedProfile: ParsedProfile = {
      name: profile.name ?? undefined,
      email: profile.email ?? undefined,
      phone: profile.phone ?? undefined,
      experience: profile.experience as ParsedProfile['experience'],
      projects: profile.projects as ParsedProfile['projects'],
      skills: profile.skills as ParsedProfile['skills'],
      education: profile.education as ParsedProfile['education'],
    }

    const content = await generateCoverLetter(
      parsedProfile,
      job.title,
      job.company,
      job.description,
      job.recruiterName ?? undefined
    )

    // Upsert application
    let appId = applicationId
    if (!appId) {
      const existing = await prisma.application.findFirst({
        where: { userId: session.user.id, jobPostingId: jobId },
      })
      appId = existing?.id
      if (!appId) {
        const app = await prisma.application.create({
          data: { userId: session.user.id, jobPostingId: jobId },
        })
        appId = app.id
      }
    }

    const coverLetter = await prisma.coverLetter.upsert({
      where: { applicationId: appId },
      update: { content, version: { increment: 1 } },
      create: {
        userId: session.user.id,
        applicationId: appId,
        jobPostingId: jobId,
        content,
      },
    })

    return NextResponse.json({
      coverLetterId: coverLetter.id,
      applicationId: appId,
      content,
    })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 422 })
    }
    console.error('Cover letter error:', err)
    return NextResponse.json({ error: 'Failed to generate cover letter' }, { status: 500 })
  }
}
