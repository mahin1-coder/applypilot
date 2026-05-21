import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const updateSchema = z.object({
  status: z
    .enum([
      'FOUND',
      'RESUME_GENERATED',
      'READY_TO_APPLY',
      'APPLIED',
      'MESSAGE_DRAFTED',
      'MESSAGE_SENT',
      'INTERVIEW',
      'REJECTED',
      'OFFER',
    ])
    .optional(),
  notes: z.string().optional(),
  appliedAt: z.string().optional(),
})

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const app = await prisma.application.findFirst({
    where: { id: params.id, userId: session.user.id },
    include: {
      jobPosting: true,
      tailoredResume: true,
      coverLetter: true,
      recruiterMsg: true,
    },
  })

  if (!app) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  return NextResponse.json({ application: app })
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const data = updateSchema.parse(body)

    const result = await prisma.application.updateMany({
      where: { id: params.id, userId: session.user.id },
      data: {
        ...data,
        appliedAt: data.appliedAt ? new Date(data.appliedAt) : undefined,
      },
    })

    if (result.count === 0) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    await prisma.activityLog.create({
      data: {
        userId: session.user.id,
        action: 'application_updated',
        details: { applicationId: params.id, ...data },
      },
    })

    return NextResponse.json({ success: true })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 422 })
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
