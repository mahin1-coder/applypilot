'use client'

import { useState, useCallback } from 'react'
import { useForm } from 'react-hook-form'
import { Input, Textarea } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { MatchBadge } from '@/components/jobs/match-badge'
import { Badge } from '@/components/ui/badge'
import { Search, Globe, FileText, Plus, ExternalLink, ArrowRight, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import Link from 'next/link'
import { cn, timeAgo } from '@/lib/utils'
import type { JobPostingData } from '@/types'

type Mode = 'search' | 'url' | 'text'

interface SearchResult extends JobPostingData {
  id?: string
  matchScore?: number
  createdAt?: string
  saved?: boolean
}

export default function JobsPage() {
  const [mode, setMode] = useState<Mode>('search')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [savingId, setSavingId] = useState<string | null>(null)

  const searchForm = useForm<{ query: string; location?: string; remote?: boolean }>()
  const urlForm = useForm<{ url: string }>()
  const textForm = useForm<{ text: string; title?: string; company?: string }>()

  const handleSearch = async (data: { query: string; location?: string }) => {
    setLoading(true)
    setResults([])
    try {
      const res = await fetch('/api/jobs/search?mode=search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json.error ?? 'Search failed'); return }
      setResults(json.results ?? [])
      if (!json.results?.length) toast('No results found. Try different keywords.')
    } finally {
      setLoading(false)
    }
  }

  const handleUrlImport = async (data: { url: string }) => {
    setLoading(true)
    setResults([])
    try {
      const res = await fetch('/api/jobs/search?mode=import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: data.url }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json.error ?? 'Import failed'); return }
      setResults(json.job ? [json.job] : [])
    } finally {
      setLoading(false)
    }
  }

  const handleTextImport = async (data: { text: string; title?: string; company?: string }) => {
    setLoading(true)
    setResults([])
    try {
      const res = await fetch('/api/jobs/search?mode=import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: data.text, title: data.title, company: data.company }),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json.error ?? 'Parse failed'); return }
      setResults(json.job ? [json.job] : [])
    } finally {
      setLoading(false)
    }
  }

  const saveJob = async (job: SearchResult) => {
    const tempId = job.id ?? `temp-${Date.now()}`
    setSavingId(tempId)
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(job),
      })
      const json = await res.json()
      if (!res.ok) { toast.error(json.error ?? 'Failed to save'); return }
      toast.success('Job saved to your list!')
      setResults((prev) => prev.map((r) => r === job ? { ...r, id: json.id, saved: true } : r))
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Find Jobs</h1>
        <p className="text-gray-400 text-sm mt-1">Search live listings or import any job by URL or pasting the description.</p>
      </div>

      {/* Mode tabs */}
      <div className="flex gap-1 bg-gray-900 border border-gray-800 rounded-xl p-1 w-fit">
        {([
          { key: 'search', label: 'Search Adzuna', icon: Search },
          { key: 'url', label: 'Import URL', icon: Globe },
          { key: 'text', label: 'Paste Text', icon: FileText },
        ] as const).map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setMode(key)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition',
              mode === key
                ? 'bg-brand-600 text-white'
                : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'
            )}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Input panel */}
      <Card>
        {mode === 'search' && (
          <form onSubmit={searchForm.handleSubmit(handleSearch)} className="flex flex-col sm:flex-row gap-3">
            <Input
              placeholder="Software engineer intern, data analyst..."
              className="flex-1"
              {...searchForm.register('query', { required: true })}
            />
            <Input
              placeholder="Location (optional)"
              className="sm:w-44"
              {...searchForm.register('location')}
            />
            <Button type="submit" loading={loading} size="md">
              <Search className="w-4 h-4 mr-1" /> Search
            </Button>
          </form>
        )}

        {mode === 'url' && (
          <form onSubmit={urlForm.handleSubmit(handleUrlImport)} className="flex gap-3">
            <Input
              type="url"
              placeholder="https://jobs.lever.co/company/..."
              className="flex-1"
              {...urlForm.register('url', { required: true })}
            />
            <Button type="submit" loading={loading}>
              <Globe className="w-4 h-4 mr-1" /> Import
            </Button>
          </form>
        )}

        {mode === 'text' && (
          <form onSubmit={textForm.handleSubmit(handleTextImport)} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Input placeholder="Job title (optional hint)" {...textForm.register('title')} />
              <Input placeholder="Company (optional hint)" {...textForm.register('company')} />
            </div>
            <Textarea
              placeholder="Paste the full job description here..."
              rows={8}
              {...textForm.register('text', { required: true })}
            />
            <div className="flex justify-end">
              <Button type="submit" loading={loading}>
                <FileText className="w-4 h-4 mr-1" /> Parse Job
              </Button>
            </div>
          </form>
        )}
      </Card>

      {/* Results */}
      {results.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs text-gray-500">{results.length} result{results.length !== 1 ? 's' : ''}</p>
          {results.map((job, i) => (
            <Card key={job.id ?? i} className="hover:border-gray-700 transition">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-white text-sm">{job.title}</h3>
                    {job.matchScore !== undefined && <MatchBadge score={job.matchScore} size="sm" />}
                  </div>
                  <p className="text-sm text-gray-400 mt-0.5">
                    {job.company}
                    {job.location && <span className="text-gray-600"> · {job.location}</span>}
                    {job.salary && <span className="text-green-400 ml-2 text-xs">{job.salary}</span>}
                  </p>
                  {job.description && (
                    <p className="text-xs text-gray-500 mt-2 line-clamp-2">{job.description}</p>
                  )}
                  {job.skills && job.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {job.skills.slice(0, 6).map((s) => (
                        <Badge key={s} variant="secondary" className="text-xs">{s}</Badge>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2 shrink-0">
                  {job.applicationUrl && (
                    <a
                      href={job.applicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-gray-500 hover:text-brand-400 transition"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  {job.saved ? (
                    <Link
                      href={`/jobs/${job.id}`}
                      className="flex items-center gap-1 text-xs text-brand-400 hover:text-brand-300"
                    >
                      View <ArrowRight className="w-3 h-3" />
                    </Link>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => saveJob(job)}
                      loading={savingId === (job.id ?? `temp-${i}`)}
                    >
                      <Plus className="w-3 h-3 mr-1" /> Save
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
