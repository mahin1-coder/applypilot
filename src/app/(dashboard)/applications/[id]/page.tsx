'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/input'
import { MatchBadge } from '@/components/jobs/match-badge'
import { Spinner } from '@/components/ui/spinner'
import {
  ArrowLeft, Download, ExternalLink, CheckCircle, Send, Copy, FileText, Mail, MessageSquare
} from 'lucide-react'
import Link from 'next/link'
import { APPLICATION_STATUS_LABELS, APPLICATION_STATUS_COLORS } from '@/types'
import type { ApplicationStatus } from '@/types'
import toast from 'react-hot-toast'
import { cn } from '@/lib/utils'

interface ApplicationDetail {
  id: string
  status: string
  notes?: string
  appliedAt?: string
  createdAt: string
  updatedAt: string
  jobPosting: {
    id: string
    title: string
    company: string
    location?: string
    applicationUrl?: string
    matchScore?: number
  }
  tailoredResume?: {
    id: string
    latexSource?: string
    plainText?: string
    pdfUrl?: string
    tailoringNotes?: string
  }
  coverLetter?: {
    id: string
    body: string
    fileUrl?: string
  }
  recruiterMsg?: {
    id: string
    body: string
    platform?: string
    status: string
  }
}

type Tab = 'resume' | 'cover' | 'message'

export default function ApplicationDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [app, setApp] = useState<ApplicationDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<Tab>('resume')
  const [resumeView, setResumeView] = useState<'latex' | 'plain'>('plain')
  const [notes, setNotes] = useState('')
  const [savingNotes, setSavingNotes] = useState(false)
  const [generatingMsg, setGeneratingMsg] = useState(false)
  const [markingSent, setMarkingSent] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)

  useEffect(() => {
    fetch(`/api/applications/${id}`).then(async (r) => {
      if (!r.ok) { toast.error('Not found'); router.push('/applications'); return }
      const json = await r.json()
      setApp(json)
      setNotes(json.notes ?? '')
      setLoading(false)
    })
  }, [id, router])

  const saveNotes = async () => {
    setSavingNotes(true)
    try {
      await fetch(`/api/applications/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes }),
      })
      toast.success('Notes saved')
    } finally {
      setSavingNotes(false)
    }
  }

  const updateStatus = async (status: string) => {
    setUpdatingStatus(true)
    try {
      const res = await fetch(`/api/applications/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, ...(status === 'APPLIED' ? { appliedAt: new Date().toISOString() } : {}) }),
      })
      const json = await res.json()
      setApp((prev) => prev ? { ...prev, status: json.status ?? status } : prev)
      toast.success('Status updated')
    } finally {
      setUpdatingStatus(false)
    }
  }

  const generateMessage = async () => {
    setGeneratingMsg(true)
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ applicationId: id, platform: 'LinkedIn' }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json.error ?? 'Failed'); return }
      setApp((prev) => prev ? { ...prev, recruiterMsg: json } : prev)
      setTab('message')
      toast.success('Message generated')
    } finally {
      setGeneratingMsg(false)
    }
  }

  const markMessageSent = async () => {
    if (!app?.recruiterMsg) return
    setMarkingSent(true)
    try {
      await fetch('/api/messages', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messageId: app.recruiterMsg.id, applicationId: id, status: 'SENT' }),
      })
      setApp((prev) =>
        prev && prev.recruiterMsg
          ? { ...prev, recruiterMsg: { ...prev.recruiterMsg, status: 'SENT' }, status: 'MESSAGE_SENT' }
          : prev
      )
      toast.success('Message marked as sent')
    } finally {
      setMarkingSent(false)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    toast.success('Copied to clipboard')
  }

  if (loading) return <div className="flex justify-center py-20"><Spinner /></div>
  if (!app) return null

  return (
    <div className="max-w-3xl space-y-6">
      {/* Header */}
      <div className="flex items-start gap-3">
        <Link href="/applications" className="text-gray-500 hover:text-gray-300 mt-1">
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl font-bold text-white">{app.jobPosting.title}</h1>
            <Badge variant="custom" className={APPLICATION_STATUS_COLORS[app.status as ApplicationStatus]}>
              {APPLICATION_STATUS_LABELS[app.status as ApplicationStatus]}
            </Badge>
          </div>
          <p className="text-gray-400 text-sm">
            {app.jobPosting.company}
            {app.jobPosting.location && <span className="text-gray-600"> · {app.jobPosting.location}</span>}
          </p>
        </div>
        {app.jobPosting.matchScore !== undefined && <MatchBadge score={app.jobPosting.matchScore} />}
      </div>

      {/* Quick actions */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => updateStatus('APPLIED')}
          loading={updatingStatus}
          disabled={['APPLIED', 'MESSAGE_SENT', 'INTERVIEW', 'OFFER'].includes(app.status)}
        >
          <CheckCircle className="w-3.5 h-3.5 mr-1.5" />
          Mark Applied
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => updateStatus('INTERVIEW')}
          loading={updatingStatus}
          disabled={app.status === 'INTERVIEW'}
        >
          Mark Interview
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => updateStatus('OFFER')}
          loading={updatingStatus}
          disabled={app.status === 'OFFER'}
        >
          Mark Offer
        </Button>
        {app.jobPosting.applicationUrl && (
          <a
            href={app.jobPosting.applicationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-1.5 rounded-lg text-sm font-medium transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Open Application
          </a>
        )}
        {!app.recruiterMsg && (
          <Button variant="outline" size="sm" onClick={generateMessage} loading={generatingMsg}>
            <MessageSquare className="w-3.5 h-3.5 mr-1.5" />
            Generate Recruiter Message
          </Button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-gray-800">
        {([
          { key: 'resume', label: 'Resume', icon: FileText, has: !!app.tailoredResume },
          { key: 'cover', label: 'Cover Letter', icon: Mail, has: !!app.coverLetter },
          { key: 'message', label: 'Recruiter Message', icon: MessageSquare, has: !!app.recruiterMsg },
        ] as const).map(({ key, label, icon: Icon, has }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 text-sm font-medium border-b-2 transition -mb-px',
              tab === key
                ? 'border-brand-500 text-brand-400'
                : 'border-transparent text-gray-500 hover:text-gray-300',
              !has && 'opacity-50'
            )}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'resume' && (
        <Card>
          {app.tailoredResume ? (
            <>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-white">Tailored Resume</h3>
                <div className="flex items-center gap-2">
                  <div className="flex gap-1 bg-gray-800 rounded-lg p-0.5">
                    <button
                      onClick={() => setResumeView('plain')}
                      className={cn('px-3 py-1 rounded text-xs font-medium transition', resumeView === 'plain' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white')}
                    >
                      Plain Text
                    </button>
                    <button
                      onClick={() => setResumeView('latex')}
                      className={cn('px-3 py-1 rounded text-xs font-medium transition', resumeView === 'latex' ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-white')}
                    >
                      LaTeX
                    </button>
                  </div>
                  {app.tailoredResume.pdfUrl && (
                    <a
                      href={app.tailoredResume.pdfUrl}
                      download
                      className="flex items-center gap-1 text-xs text-brand-400 hover:text-brand-300"
                    >
                      <Download className="w-3.5 h-3.5" />
                      PDF
                    </a>
                  )}
                  <button
                    onClick={() => copyToClipboard(resumeView === 'latex' ? (app.tailoredResume?.latexSource ?? '') : (app.tailoredResume?.plainText ?? ''))}
                    className="text-gray-500 hover:text-gray-300"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <pre className="text-xs text-gray-300 bg-gray-800/50 rounded-lg p-4 overflow-x-auto max-h-[500px] overflow-y-auto whitespace-pre-wrap">
                {resumeView === 'latex'
                  ? (app.tailoredResume.latexSource ?? 'LaTeX source not available')
                  : (app.tailoredResume.plainText ?? 'Plain text not available')}
              </pre>
              {app.tailoredResume.tailoringNotes && (
                <div className="mt-4 p-3 bg-brand-900/20 border border-brand-800 rounded-lg">
                  <p className="text-xs font-medium text-brand-400 mb-1">AI Tailoring Notes</p>
                  <p className="text-xs text-gray-400">{app.tailoredResume.tailoringNotes}</p>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-10 text-gray-500">
              <FileText className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No tailored resume yet.</p>
              <Link
                href={`/jobs/${app.jobPosting.id}`}
                className="text-xs text-brand-400 hover:text-brand-300 mt-2 inline-block"
              >
                Go to job page to tailor →
              </Link>
            </div>
          )}
        </Card>
      )}

      {tab === 'cover' && (
        <Card>
          {app.coverLetter ? (
            <>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-white">Cover Letter</h3>
                <button
                  onClick={() => copyToClipboard(app.coverLetter?.body ?? '')}
                  className="text-gray-500 hover:text-gray-300"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap bg-gray-800/50 rounded-lg p-4">
                {app.coverLetter.body}
              </div>
            </>
          ) : (
            <div className="text-center py-10 text-gray-500">
              <Mail className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No cover letter yet.</p>
              <Link
                href={`/jobs/${app.jobPosting.id}`}
                className="text-xs text-brand-400 hover:text-brand-300 mt-2 inline-block"
              >
                Go to job page to generate →
              </Link>
            </div>
          )}
        </Card>
      )}

      {tab === 'message' && (
        <Card>
          {app.recruiterMsg ? (
            <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-white">Recruiter Message</h3>
                  <p className="text-xs text-gray-500 mt-0.5">Platform: {app.recruiterMsg.platform ?? 'LinkedIn'}</p>
                </div>
                <div className="flex items-center gap-2">
                  {app.recruiterMsg.status === 'SENT' ? (
                    <Badge variant="custom" className="bg-green-900/30 text-green-400 border-green-800">Sent</Badge>
                  ) : (
                    <Button size="sm" onClick={markMessageSent} loading={markingSent}>
                      <Send className="w-3 h-3 mr-1" />
                      Mark Sent
                    </Button>
                  )}
                  <button
                    onClick={() => copyToClipboard(app.recruiterMsg?.body ?? '')}
                    className="text-gray-500 hover:text-gray-300"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap bg-gray-800/50 rounded-lg p-4">
                {app.recruiterMsg.body}
              </div>
              <p className="text-xs text-gray-600 mt-3">
                Review and edit before sending. ApplyPilot never sends messages on your behalf.
              </p>
            </>
          ) : (
            <div className="text-center py-10 text-gray-500">
              <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-30" />
              <p className="text-sm">No recruiter message yet.</p>
              <button onClick={generateMessage} className="text-xs text-brand-400 hover:text-brand-300 mt-2">
                Generate one →
              </button>
            </div>
          )}
        </Card>
      )}

      {/* Notes */}
      <Card>
        <h3 className="font-semibold text-white mb-3">Notes</h3>
        <Textarea
          rows={4}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Track contacts, interview prep, follow-up dates..."
          className="bg-gray-800 border-gray-700"
        />
        <div className="flex justify-end mt-3">
          <Button size="sm" variant="secondary" onClick={saveNotes} loading={savingNotes}>
            Save Notes
          </Button>
        </div>
      </Card>
    </div>
  )
}
