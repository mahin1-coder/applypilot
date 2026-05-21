import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { saveFile } from '@/lib/storage'
import { extractTextFromBuffer, parseResumeWithAI } from '@/services/resume-parser'

const ALLOWED_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
  'text/plain',
  'text/x-tex',
])

const MAX_SIZE = 10 * 1024 * 1024 // 10 MB

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const formData = await req.formData()
  const file = formData.get('file') as File | null

  if (!file) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 })
  }

  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json(
      { error: 'Unsupported file type. Upload PDF, DOCX, or TXT.' },
      { status: 415 }
    )
  }

  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: 'File too large (max 10 MB)' }, { status: 413 })
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const fileUrl = await saveFile(buffer, file.name, 'resumes')

  // Save source record
  const source = await prisma.resumeSource.create({
    data: {
      userId: session.user.id,
      fileName: file.name,
      fileUrl,
      fileType: file.type,
    },
  })

  // Extract text
  let rawText = ''
  try {
    rawText = await extractTextFromBuffer(buffer, file.type)
  } catch (err) {
    console.error('Text extraction error:', err)
    return NextResponse.json({ error: 'Could not read file content' }, { status: 422 })
  }

  // Parse with AI
  let parsed = null
  let parseError = null
  try {
    parsed = await parseResumeWithAI(rawText)
    await prisma.resumeSource.update({
      where: { id: source.id },
      data: { parsedAt: new Date() },
    })
  } catch (err) {
    parseError = err instanceof Error ? err.message : 'Parse failed'
    console.error('AI parse error:', parseError)
  }

  await prisma.activityLog.create({
    data: {
      userId: session.user.id,
      action: 'resume_uploaded',
      details: { fileName: file.name, sourceId: source.id },
    },
  })

  return NextResponse.json({
    sourceId: source.id,
    fileUrl,
    rawText: rawText.slice(0, 500), // preview only
    parsed,
    parseError,
  })
}
