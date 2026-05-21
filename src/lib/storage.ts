import fs from 'fs'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'

const STORAGE_TYPE = process.env.STORAGE_TYPE ?? 'local'
const UPLOAD_DIR = process.env.UPLOAD_DIR ?? './uploads'

export async function saveFile(
  buffer: Buffer,
  originalName: string,
  folder = 'resumes'
): Promise<string> {
  const ext = path.extname(originalName)
  const filename = `${uuidv4()}${ext}`

  if (STORAGE_TYPE === 's3') {
    return saveToS3(buffer, `${folder}/${filename}`, originalName)
  }

  return saveLocally(buffer, folder, filename)
}

async function saveLocally(buffer: Buffer, folder: string, filename: string): Promise<string> {
  const dir = path.join(process.cwd(), UPLOAD_DIR, folder)
  fs.mkdirSync(dir, { recursive: true })
  const fullPath = path.join(dir, filename)
  fs.writeFileSync(fullPath, buffer)
  return `/uploads/${folder}/${filename}`
}

async function saveToS3(buffer: Buffer, key: string, originalName: string): Promise<string> {
  // Dynamic import so S3 SDK is only loaded when needed
  const { S3Client, PutObjectCommand } = await import('@aws-sdk/client-s3')

  const client = new S3Client({
    region: process.env.AWS_REGION ?? 'us-east-1',
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
    },
  })

  await client.send(
    new PutObjectCommand({
      Bucket: process.env.AWS_S3_BUCKET!,
      Key: key,
      Body: buffer,
      ContentType: getMimeType(originalName),
    })
  )

  return `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`
}

function getMimeType(filename: string): string {
  const ext = path.extname(filename).toLowerCase()
  const map: Record<string, string> = {
    '.pdf': 'application/pdf',
    '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    '.doc': 'application/msword',
    '.tex': 'text/x-tex',
    '.txt': 'text/plain',
  }
  return map[ext] ?? 'application/octet-stream'
}

export function getLocalFilePath(url: string): string {
  if (url.startsWith('/uploads/')) {
    return path.join(process.cwd(), UPLOAD_DIR, url.replace('/uploads/', ''))
  }
  return url
}
