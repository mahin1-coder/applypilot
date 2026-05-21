import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const createSchema = z.object({
  title: z.string().min(2),
  company: z.string().min(1),
  location: z.string().optional(),
  locationType: z.enum(['remote', 'hybrid', 'on-site']).optional(),
  jobType: z.enum(['internship', 'full-time', 'part-time', 'contract']).optional(),
  description: z.string().min(10),
  requiredSkills: z.array(z.string()).default([]),
  preferredSkills: z.array(z.string()).default([]),
  qualifications: z.array(z.string()).default([]),
  recruiterName: z.string().optional(),
  recruiterTitle: z.string().optional(),
  recruiterLinkedIn: z.string().optional(),
  applicationUrl: z.string().url().optional().or(z.literal('')),
  source: z.string().optional(),
  salary: z.string().optional(),
  postedAt: z.string().optional(),
  jobSearchId: z.string().optional(),
})

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const page = Math.max(1, Number(searchParams.get('page') ?? 1))
  const limit = Math.min(50, Number(searchParams.get('limit') ?? 20))
  const skip = (page - 1) * limit

  const [jobs, total] = await Promise.all([
    prisma.jobPosting.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        applications: {
          where: { userId: session.user.id },
          select: { id: true, status: true },
        },
      },
    }),
    prisma.jobPosting.count({ where: { userId: session.user.id } }),
  ])

  return NextResponse.json({ jobs, total, page, limit })
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const data = createSchema.parse(body)

    const job = await prisma.jobPosting.create({
      data: { ...data, userId: session.user.id },
    })

    return NextResponse.json({ job }, { status: 201 })
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: err.errors }, { status: 422 })
    }
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
