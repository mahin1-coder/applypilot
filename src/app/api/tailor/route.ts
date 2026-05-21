import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { tailorResume } from '@/services/resume-tailor'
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

    // Load profile
    const profile = await prisma.userProfile.findUnique({
      where: { userId: session.user.id },
    })

    if (!profile) {
      return NextResponse.json(
        { error: 'Profile not found. Upload your resume first.' },
        { status: 422 }
      )
    }

    // Load job
    const job = await prisma.jobPosting.findFirst({
      where: { id: jobId, userId: session.user.id },
    })

    if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 })

    // Build profile object for service
    const parsedProfile: ParsedProfile = {
      name: profile.name ?? undefined,
      email: profile.email ?? undefined,
      phone: profile.phone ?? undefined,
      linkedIn: profile.linkedIn ?? undefined,
      github: profile.github ?? undefined,
      portfolio: profile.portfolio ?? undefined,
      workAuthorization: profile.workAuthorization,
      sponsorshipNeeded: profile.sponsorshipNeeded,
      education: profile.education as ParsedProfile['education'],
      experience: profile.experience as ParsedProfile['experience'],
      projects: profile.projects as ParsedProfile['projects'],
      skills: profile.skills as ParsedProfile['skills'],
    }

    const result = await tailorResume(
      parsedProfile,
      job.title,
      job.description,
      job.company
    )

    // Find or create application
    let appId = applicationId
    if (!appId) {
      const existing = await prisma.application.findFirst({
        where: { userId: session.user.id, jobPostingId: jobId },
      })
      if (existing) {
        appId = existing.id
      } else {
        const app = await prisma.application.create({
          data: { userId: session.user.id, jobPostingId: jobId },
        })
        appId = app.id
      }
    }

    // Upsert tailored resume
    const tailored = await prisma.tailoredResume.upsert({
      where: { applicationId: appId },
      update: {
        latexContent: result.latexContent,
        pdfUrl: result.pdfUrl ?? undefined,
        plainText: result.plainText,
        version: { increment: 1 },
      },
      create: {
        userId: session.user.id,
        applicationId: appId,
        jobPostingId: jobId,
        latexContent: result.latexContent,
        pdfUrl: result.pdfUrl ?? undefined,
        plainText: result.plainText,
      },
    })

    // Update application status
    await prisma.application.update({
      where: { id: appId },
      data: { status: 'RESUME_GENERATED' },
    })

    await prisma.activityLog.create({
      data: {
        userId: session.user.id,
        action: 'resume_tailored',
        details: { jobId, applicationId: appId },
      },
    })

    return NextResponse.json({
      tailoredResumeId: tailored.id,
      applicationId: appId,
      latexContent: tailored.latexContent,
      pdfUrl: tailored.pdfUrl,
      plainText: tailored.plainText,
      tailoringNotes: result.tailoringNotes,
    })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 422 })
    }
    console.error('Tailor error:', err)
    return NextResponse.json({ error: 'Failed to tailor resume' }, { status: 500 })
  }
}
