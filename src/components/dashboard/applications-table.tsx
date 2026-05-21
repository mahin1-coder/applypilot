'use client'

import { APPLICATION_STATUS_COLORS, APPLICATION_STATUS_LABELS } from '@/types'
import type { ApplicationStatus, ApplicationRow } from '@/types'
import { MatchBadge } from '@/components/jobs/match-badge'
import { Badge } from '@/components/ui/badge'
import { formatDate, timeAgo } from '@/lib/utils'
import { ExternalLink, Download, FileText } from 'lucide-react'
import Link from 'next/link'

interface ApplicationsTableProps {
  applications: ApplicationRow[]
}

export function ApplicationsTable({ applications }: ApplicationsTableProps) {
  if (applications.length === 0) {
    return (
      <div className="text-center py-16 text-gray-500">
        <FileText className="w-10 h-10 mx-auto mb-3 opacity-30" />
        <p className="text-sm">No applications yet.</p>
        <p className="text-xs mt-1">Find a job and click &quot;Apply&quot; to get started.</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-800 text-left">
            <th className="pb-3 pr-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Role</th>
            <th className="pb-3 pr-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Company</th>
            <th className="pb-3 pr-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Match</th>
            <th className="pb-3 pr-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
            <th className="pb-3 pr-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">Added</th>
            <th className="pb-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Files</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-800/50">
          {applications.map((app) => (
            <tr key={app.id} className="hover:bg-gray-800/30 transition group">
              <td className="py-3 pr-4">
                <Link
                  href={`/applications/${app.id}`}
                  className="font-medium text-gray-200 hover:text-brand-400 transition"
                >
                  {app.jobPosting.title}
                </Link>
                {app.jobPosting.location && (
                  <p className="text-xs text-gray-500 mt-0.5">{app.jobPosting.location}</p>
                )}
              </td>
              <td className="py-3 pr-4 text-gray-300">{app.jobPosting.company}</td>
              <td className="py-3 pr-4">
                {app.jobPosting.matchScore !== undefined && app.jobPosting.matchScore !== null ? (
                  <MatchBadge score={app.jobPosting.matchScore} size="sm" />
                ) : (
                  <span className="text-gray-600 text-xs">—</span>
                )}
              </td>
              <td className="py-3 pr-4">
                <Badge
                  variant="custom"
                  className={APPLICATION_STATUS_COLORS[app.status as ApplicationStatus]}
                >
                  {APPLICATION_STATUS_LABELS[app.status as ApplicationStatus]}
                </Badge>
              </td>
              <td className="py-3 pr-4 text-gray-500 text-xs" title={formatDate(app.createdAt)}>
                {timeAgo(app.createdAt)}
              </td>
              <td className="py-3">
                <div className="flex items-center gap-2">
                  {app.tailoredResume?.pdfUrl && (
                    <a
                      href={app.tailoredResume.pdfUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-gray-500 hover:text-brand-400 transition"
                      title="Download resume PDF"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {app.jobPosting.applicationUrl && (
                    <a
                      href={app.jobPosting.applicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-gray-500 hover:text-brand-400 transition"
                      title="Open job posting"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
