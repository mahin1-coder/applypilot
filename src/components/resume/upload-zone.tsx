'use client'

import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { UploadCloud, FileText, CheckCircle, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'
import type { ParsedProfile } from '@/types'

interface UploadZoneProps {
  onParsed: (profile: ParsedProfile, sourceId: string) => void
}

const ACCEPTED = {
  'application/pdf': ['.pdf'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/msword': ['.doc'],
  'text/plain': ['.txt'],
  'text/x-tex': ['.tex'],
}

type State = 'idle' | 'uploading' | 'success' | 'error'

export function UploadZone({ onParsed }: UploadZoneProps) {
  const [state, setState] = useState<State>('idle')
  const [error, setError] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)

  const onDrop = useCallback(
    async (accepted: File[]) => {
      const file = accepted[0]
      if (!file) return

      setFileName(file.name)
      setState('uploading')
      setError(null)

      const formData = new FormData()
      formData.append('file', file)

      try {
        const res = await fetch('/api/resume/upload', { method: 'POST', body: formData })
        const json = await res.json()

        if (!res.ok) {
          setError(json.error ?? 'Upload failed')
          setState('error')
          return
        }

        if (json.parsed) {
          setState('success')
          onParsed(json.parsed, json.sourceId)
        } else {
          setError(json.parseError ?? 'Could not parse resume')
          setState('error')
        }
      } catch {
        setError('Network error. Please try again.')
        setState('error')
      }
    },
    [onParsed]
  )

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: ACCEPTED,
    maxFiles: 1,
    maxSize: 10 * 1024 * 1024,
  })

  return (
    <div
      {...getRootProps()}
      className={cn(
        'relative flex flex-col items-center justify-center gap-3 p-10 rounded-2xl border-2 border-dashed cursor-pointer transition-all',
        isDragActive
          ? 'border-brand-500 bg-brand-900/20'
          : state === 'error'
            ? 'border-red-700 bg-red-900/10'
            : state === 'success'
              ? 'border-green-700 bg-green-900/10'
              : 'border-gray-700 bg-gray-900 hover:border-gray-500 hover:bg-gray-800/50'
      )}
    >
      <input {...getInputProps()} />

      {state === 'uploading' ? (
        <>
          <Spinner className="w-8 h-8 text-brand-400" />
          <p className="text-sm text-gray-300">Uploading and parsing your resume…</p>
        </>
      ) : state === 'success' ? (
        <>
          <CheckCircle className="w-10 h-10 text-green-400" />
          <p className="text-sm font-medium text-green-300">Parsed successfully</p>
          <p className="text-xs text-gray-500">{fileName}</p>
          <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setState('idle') }}>
            Upload a different file
          </Button>
        </>
      ) : state === 'error' ? (
        <>
          <AlertCircle className="w-10 h-10 text-red-400" />
          <p className="text-sm font-medium text-red-300">Upload failed</p>
          <p className="text-xs text-gray-500">{error}</p>
          <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setState('idle') }}>
            Try again
          </Button>
        </>
      ) : (
        <>
          <UploadCloud className="w-10 h-10 text-gray-500" />
          <div className="text-center">
            <p className="text-sm font-medium text-gray-300">
              {isDragActive ? 'Drop it here' : 'Drag & drop your resume'}
            </p>
            <p className="text-xs text-gray-500 mt-1">PDF, DOCX, or TXT · Max 10 MB</p>
          </div>
          <Button variant="outline" size="sm">Browse files</Button>
        </>
      )}
    </div>
  )
}
