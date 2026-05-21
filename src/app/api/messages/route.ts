import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'
import { generateRecruiterMessage } from '@/services/recruiter-message'
import type { ParsedProfile } from '@/types'

const schema = z.object({
  applicationId: z.string(),
  platform: z.enum(['linkedin', 'email', 'handshake']).default('linkedin'),
})

const updateSchema = z.object({
  content: z.string().optional(),
  status: z.enum(['drafted', 'approved', 'sent']).optional(),
  sentAt: z.string().optional(),
})

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const { applicationId, platform } = schema.parse(body)

    const [app, profile] = await Promise.all([
      prisma.application.findFirst({
        where: { id: applicationId, userId: session.user.id },
        include: { jobPosting: true },
      }),
      prisma.userProfile.findUnique({ where: { userId: session.user.id } }),
    ])

    if (!app) return NextResponse.json({ error: 'Application not found' }, { status: 404 })
    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 422 })
    }

    const parsedProfile: ParsedProfile = {
      name: profile.name ?? undefined,
      experience: profile.experience as ParsedProfile['experience'],
      skills: profile.skills as ParsedProfile['skills'],
      education: profile.education as ParsedProfile['education'],
      projects: profile.projects as ParsedProfile['projects'],
    }

    const content = await generateRecruiterMessage(
      parsedProfile,
      app.jobPosting.title,
      app.jobPosting.company,
      app.jobPosting.recruiterName ?? undefined,
      app.jobPosting.recruiterTitle ?? undefined,
      platform
    )

    const msg = await prisma.recruiterMessage.upsert({
      where: { applicationId },
      update: { content, status: 'drafted', platform },
      create: {
        applicationId,
        userId: session.user.id,
        content,
        platform,
        recipientName: app.jobPosting.recruiterName ?? undefined,
        recipientTitle: app.jobPosting.recruiterTitle ?? undefined,
      },
    })

    await prisma.application.update({
      where: { id: applicationId },
      data: { status: 'MESSAGE_DRAFTED' },
    })

    return NextResponse.json({ messageId: msg.id, content })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 422 })
    }
    console.error('Message error:', err)
    return NextResponse.json({ error: 'Failed to generate message' }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const { applicationId, ...data } = z
      .object({ applicationId: z.string() })
      .merge(updateSchema)
      .parse(body)

    await prisma.recruiterMessage.updateMany({
      where: { applicationId, userId: session.user.id },
      data: { ...data, sentAt: data.sentAt ? new Date(data.sentAt) : undefined },
    })

    if (data.status === 'sent') {
      await prisma.application.updateMany({
        where: { id: applicationId, userId: session.user.id },
        data: { status: 'MESSAGE_SENT' },
      })
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 422 })
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
