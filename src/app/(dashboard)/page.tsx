import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { ApplicationsTable } from '@/components/dashboard/applications-table'
import { Card, CardTitle } from '@/components/ui/card'
import Link from 'next/link'
import { Briefcase, FileText, TrendingUp, Award, ArrowRight } from 'lucide-react'
import type { ApplicationRow } from '@/types'

export default async function DashboardPage() {
  const session = await getServerSession(authOptions)
  if (!session) return null

  const [applications, jobCount, profile] = await Promise.all([
    prisma.application.findMany({
      where: { userId: session.user.id },
      orderBy: { updatedAt: 'desc' },
      take: 10,
      include: {
        jobPosting: {
          select: { id: true, title: true, company: true, location: true, applicationUrl: true, matchScore: true },
        },
        tailoredResume: { select: { id: true, pdfUrl: true } },
        coverLetter: { select: { id: true, fileUrl: true } },
        recruiterMsg: { select: { id: true, status: true } },
      },
    }),
    prisma.jobPosting.count({ where: { userId: session.user.id } }),
    prisma.userProfile.findUnique({ where: { userId: session.user.id } }),
  ])

  const stats = {
    total: applications.length,
    applied: applications.filter((a) => ['APPLIED', 'MESSAGE_SENT', 'INTERVIEW', 'OFFER'].includes(a.status)).length,
    interviews: applications.filter((a) => a.status === 'INTERVIEW').length,
    offers: applications.filter((a) => a.status === 'OFFER').length,
  }

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Hey, {session.user.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-gray-400 mt-1">Here&apos;s your job application overview.</p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/jobs"
            className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
          >
            <Briefcase className="w-4 h-4" />
            Find Jobs
          </Link>
          {!profile && (
            <Link
              href="/profile"
              className="flex items-center gap-2 bg-yellow-600 hover:bg-yellow-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition"
            >
              Upload Resume First
              <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>
      </div>

      {/* No profile warning */}
      {!profile && (
        <div className="bg-yellow-900/20 border border-yellow-800 rounded-xl p-4 flex items-center gap-3">
          <span className="text-yellow-400 text-sm">
            Upload your resume in the{' '}
            <Link href="/profile" className="underline font-medium">
              Profile
            </Link>{' '}
            section to unlock AI tailoring, match scoring, and cover letters.
          </span>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Jobs Saved', value: jobCount, icon: Briefcase, color: 'text-brand-400' },
          { label: 'Applications', value: stats.total, icon: FileText, color: 'text-blue-400' },
          { label: 'Interviews', value: stats.interviews, icon: TrendingUp, color: 'text-yellow-400' },
          { label: 'Offers', value: stats.offers, icon: Award, color: 'text-green-400' },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label}>
            <div className="flex items-center justify-between">
              <p className="text-xs text-gray-500 uppercase tracking-wider">{label}</p>
              <Icon className={`w-4 h-4 ${color}`} />
            </div>
            <p className="text-3xl font-bold text-white mt-2">{value}</p>
          </Card>
        ))}
      </div>

      {/* Recent Applications */}
      <Card padding={false}>
        <div className="px-5 pt-5 pb-4 border-b border-gray-800 flex items-center justify-between">
          <CardTitle>Recent Applications</CardTitle>
          <Link href="/applications" className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1">
            View all <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        <div className="p-5">
          <ApplicationsTable applications={applications as ApplicationRow[]} />
        </div>
      </Card>
    </div>
  )
}


