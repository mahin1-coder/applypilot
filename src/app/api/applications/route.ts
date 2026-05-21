import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const createSchema = z.object({
  jobId: z.string(),
  notes: z.string().optional(),
})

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
  appliedAt: z.string().datetime().optional(),
})

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')
  const page = Math.max(1, Number(searchParams.get('page') ?? 1))
  const limit = Math.min(50, Number(searchParams.get('limit') ?? 20))

  const where: Record<string, unknown> = { userId: session.user.id }
  if (status) where.status = status

  const [applications, total] = await Promise.all([
    prisma.application.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        jobPosting: {
          select: {
            id: true,
            title: true,
            company: true,
            location: true,
            applicationUrl: true,
            matchScore: true,
          },
        },
        tailoredResume: { select: { id: true, pdfUrl: true } },
        coverLetter: { select: { id: true, fileUrl: true } },
        recruiterMsg: { select: { id: true, status: true } },
      },
    }),
    prisma.application.count({ where }),
  ])

  return NextResponse.json({ applications, total, page, limit })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const { jobId, notes } = createSchema.parse(body)

    // Verify job belongs to user
    const job = await prisma.jobPosting.findFirst({
      where: { id: jobId, userId: session.user.id },
    })
    if (!job) return NextResponse.json({ error: 'Job not found' }, { status: 404 })

    const existing = await prisma.application.findFirst({
      where: { userId: session.user.id, jobPostingId: jobId },
    })

    if (existing) {
      return NextResponse.json({ application: existing })
    }

    const application = await prisma.application.create({
      data: { userId: session.user.id, jobPostingId: jobId, notes },
    })

    return NextResponse.json({ application }, { status: 201 })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 422 })
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
