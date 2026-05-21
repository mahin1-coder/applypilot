'use client'

import { useEffect, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Card } from '@/components/ui/card'
import { ApplicationsTable } from '@/components/dashboard/applications-table'
import { Spinner } from '@/components/ui/spinner'
import { APPLICATION_STATUS_LABELS } from '@/types'
import type { ApplicationRow, ApplicationStatus } from '@/types'
import { cn } from '@/lib/utils'

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All' },
  ...Object.entries(APPLICATION_STATUS_LABELS).map(([value, label]) => ({ value, label })),
]

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationRow[]>([])
  const [loading, setLoading] = useState(true)
  const searchParams = useSearchParams()
  const router = useRouter()
  const status = searchParams.get('status') ?? ''

  useEffect(() => {
    setLoading(true)
    const url = status ? `/api/applications?status=${status}` : '/api/applications'
    fetch(url).then(async (r) => {
      if (r.ok) {
        const json = await r.json()
        setApplications(json.applications ?? [])
      }
      setLoading(false)
    })
  }, [status])

  const setStatus = (s: string) => {
    const params = new URLSearchParams(s ? { status: s } : {})
    router.push(`/applications?${params}`)
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Applications</h1>
        <p className="text-gray-400 text-sm mt-1">Track every job you&apos;ve applied to.</p>
      </div>

      {/* Status filter */}
      <div className="flex flex-wrap gap-1.5">
        {STATUS_FILTER_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => setStatus(opt.value)}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs font-medium transition',
              status === opt.value
                ? 'bg-brand-600 text-white'
                : 'bg-gray-900 border border-gray-800 text-gray-400 hover:text-gray-200'
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <Card padding={false}>
        <div className="p-5">
          {loading ? (
            <div className="flex justify-center py-12"><Spinner /></div>
          ) : (
            <ApplicationsTable applications={applications} />
          )}
        </div>
      </Card>
    </div>
  )
}
