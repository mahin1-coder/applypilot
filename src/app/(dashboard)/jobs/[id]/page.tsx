'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { MatchBadge } from '@/components/jobs/match-badge'
import { Spinner } from '@/components/ui/spinner'
import {
  ArrowLeft, ExternalLink, FileText, Mail, BarChart3,
  CheckCircle, Briefcase, MapPin, DollarSign, Calendar
} from 'lucide-react'
import toast from 'react-hot-toast'
import Link from 'next/link'

interface JobDetail {
  id: string
  title: string
  company: string
  location?: string
  salary?: string
  jobType?: string
  remote?: boolean
  description?: string
  applicationUrl?: string
  skills: string[]
  preferredSkills: string[]
  matchScore?: number
  matchDetails?: Record<string, unknown>
  createdAt: string
}

export default function JobDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [job, setJob] = useState<JobDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [tailoring, setTailoring] = useState(false)
  const [coverLoading, setCoverLoading] = useState(false)
  const [scoring, setScoring] = useState(false)

  useEffect(() => {
    fetch(`/api/jobs/${id}`).then(async (r) => {
      if (!r.ok) { toast.error('Job not found'); router.push('/jobs'); return }
      setJob(await r.json())
      setLoading(false)
    })
  }, [id, router])

  const tailorResume = async () => {
    setTailoring(true)
    try {
      const res = await fetch('/api/tailor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobPostingId: id }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json.error ?? 'Tailoring failed'); return }
      toast.success('Resume tailored! Go to Applications to download.')
      if (json.applicationId) router.push(`/applications/${json.applicationId}`)
    } finally {
      setTailoring(false)
    }
  }

  const generateCoverLetter = async () => {
    setCoverLoading(true)
    try {
      const res = await fetch('/api/cover-letter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobPostingId: id }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json.error ?? 'Failed'); return }
      toast.success('Cover letter generated!')
    } finally {
      setCoverLoading(false)
    }
  }

  const scoreMatch = async () => {
    setScoring(true)
    try {
      const res = await fetch('/api/match-score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobPostingId: id }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json.error ?? 'Scoring failed'); return }
      setJob((prev) => prev ? { ...prev, matchScore: json.score, matchDetails: json.details } : prev)
      toast.success(`Match score: ${json.score}/100`)
    } finally {
      setScoring(false)
    }
  }

  if (loading) return <div className="flex justify-center py-20"><Spinner /></div>
  if (!job) return null

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/jobs" className="text-gray-500 hover:text-gray-300 transition">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-white truncate">{job.title}</h1>
          <p className="text-gray-400 text-sm">{job.company}</p>
        </div>
        {job.matchScore !== undefined && <MatchBadge score={job.matchScore} />}
      </div>

      {/* Meta */}
      <div className="flex flex-wrap gap-3 text-sm text-gray-400">
        {job.location && (
          <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{job.location}</span>
        )}
        {job.salary && (
          <span className="flex items-center gap-1 text-green-400"><DollarSign className="w-3 h-3" />{job.salary}</span>
        )}
        {job.jobType && (
          <span className="flex items-center gap-1"><Briefcase className="w-3 h-3" />{job.jobType}</span>
        )}
        {job.remote && <Badge variant="secondary">Remote</Badge>}
        {job.applicationUrl && (
          <a href={job.applicationUrl} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-1 text-brand-400 hover:text-brand-300 transition ml-auto">
            Apply at source <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-2">
        <Button onClick={tailorResume} loading={tailoring}>
          <FileText className="w-4 h-4 mr-2" />
          Tailor Resume
        </Button>
        <Button variant="secondary" onClick={generateCoverLetter} loading={coverLoading}>
          <Mail className="w-4 h-4 mr-2" />
          Cover Letter
        </Button>
        <Button variant="outline" onClick={scoreMatch} loading={scoring}>
          <BarChart3 className="w-4 h-4 mr-2" />
          Score Match
        </Button>
      </div>

      {/* Match details */}
      {job.matchDetails && (
        <Card>
          <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-brand-400" />
            Match Breakdown
          </h3>
          <div className="space-y-2">
            {Object.entries(job.matchDetails as Record<string, { score: number; max: number; notes?: string }>).map(
              ([key, val]) => {
                if (typeof val !== 'object' || val === null) return null
                const pct = Math.round(((val.score ?? 0) / (val.max ?? 1)) * 100)
                return (
                  <div key={key}>
                    <div className="flex justify-between text-xs text-gray-400 mb-1">
                      <span className="capitalize">{key.replace(/_/g, ' ')}</span>
                      <span>{val.score}/{val.max}</span>
                    </div>
                    <div className="h-1.5 bg-gray-800 rounded-full">
                      <div
                        className="h-full bg-brand-500 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {val.notes && <p className="text-xs text-gray-600 mt-0.5">{val.notes}</p>}
                  </div>
                )
              }
            )}
          </div>
        </Card>
      )}

      {/* Skills */}
      {(job.skills?.length > 0 || job.preferredSkills?.length > 0) && (
        <Card>
          <h3 className="font-semibold text-white mb-4">Required Skills</h3>
          <div className="flex flex-wrap gap-2 mb-4">
            {job.skills?.map((s) => (
              <Badge key={s} variant="secondary">{s}</Badge>
            ))}
          </div>
          {job.preferredSkills?.length > 0 && (
            <>
              <h4 className="text-sm font-medium text-gray-400 mb-2">Preferred / Nice to Have</h4>
              <div className="flex flex-wrap gap-2">
                {job.preferredSkills?.map((s) => (
                  <Badge key={s} variant="outline" className="border-dashed">{s}</Badge>
                ))}
              </div>
            </>
          )}
        </Card>
      )}

      {/* Description */}
      {job.description && (
        <Card>
          <h3 className="font-semibold text-white mb-4">Job Description</h3>
          <div className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">{job.description}</div>
        </Card>
      )}
    </div>
  )
}
