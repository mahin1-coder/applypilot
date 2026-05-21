// ─── Shared domain types ────────────────────────────────────────────────────

export interface Education {
  institution: string
  degree: string
  field: string
  gpa?: string
  startDate: string
  endDate: string
  relevant_coursework?: string[]
  honors?: string[]
}

export interface Experience {
  company: string
  title: string
  startDate: string
  endDate: string
  location?: string
  bullets: string[]
}

export interface Project {
  name: string
  tech: string[]
  startDate?: string
  endDate?: string
  url?: string
  bullets: string[]
}

export interface SkillGroup {
  category: string
  items: string[]
}

export interface ParsedProfile {
  name?: string
  email?: string
  phone?: string
  linkedIn?: string
  github?: string
  portfolio?: string
  address?: string
  workAuthorization?: string
  sponsorshipNeeded?: boolean
  education: Education[]
  experience: Experience[]
  projects: Project[]
  skills: SkillGroup[]
  certifications?: string[]
  leadership?: string[]
  achievements?: string[]
}

export interface JobFilters {
  location?: string
  locationType?: 'remote' | 'hybrid' | 'on-site' | ''
  jobType?: 'internship' | 'full-time' | 'part-time' | 'contract' | ''
  sponsorshipRequired?: boolean
  datePosted?: 'today' | 'week' | 'month' | ''
}

export interface JobPostingData {
  id: string
  title: string
  company: string
  location?: string
  locationType?: string
  jobType?: string
  description: string
  requiredSkills: string[]
  preferredSkills: string[]
  qualifications: string[]
  recruiterName?: string
  recruiterTitle?: string
  recruiterLinkedIn?: string
  applicationUrl?: string
  source?: string
  salary?: string
  postedAt?: string
  matchScore?: number
  matchDetails?: MatchDetails
  createdAt: string
}

export interface MatchDetails {
  score: number
  skillsMatch: string[]
  skillsGap: string[]
  experienceMatch: string
  educationMatch: string
  locationMatch: string
  explanation: string
  suggestedEmphasis: string[]
}

export interface TailoredResumeData {
  latexContent: string
  pdfUrl?: string
  plainText?: string
  version: number
}

export interface ApplicationRow {
  id: string
  status: ApplicationStatus
  appliedAt?: string
  createdAt: string
  notes?: string
  jobPosting: {
    id: string
    title: string
    company: string
    location?: string
    applicationUrl?: string
    matchScore?: number
  }
  tailoredResume?: { id: string; pdfUrl?: string } | null
  coverLetter?: { id: string; fileUrl?: string } | null
  recruiterMsg?: { id: string; status: string } | null
}

export type ApplicationStatus =
  | 'FOUND'
  | 'RESUME_GENERATED'
  | 'READY_TO_APPLY'
  | 'APPLIED'
  | 'MESSAGE_DRAFTED'
  | 'MESSAGE_SENT'
  | 'INTERVIEW'
  | 'REJECTED'
  | 'OFFER'

export const APPLICATION_STATUS_LABELS: Record<ApplicationStatus, string> = {
  FOUND: 'Found',
  RESUME_GENERATED: 'Resume Ready',
  READY_TO_APPLY: 'Ready to Apply',
  APPLIED: 'Applied',
  MESSAGE_DRAFTED: 'Message Drafted',
  MESSAGE_SENT: 'Message Sent',
  INTERVIEW: 'Interview',
  REJECTED: 'Rejected',
  OFFER: 'Offer',
}

export const APPLICATION_STATUS_COLORS: Record<ApplicationStatus, string> = {
  FOUND: 'bg-slate-700 text-slate-300',
  RESUME_GENERATED: 'bg-blue-900/50 text-blue-300',
  READY_TO_APPLY: 'bg-cyan-900/50 text-cyan-300',
  APPLIED: 'bg-brand-900/50 text-brand-300',
  MESSAGE_DRAFTED: 'bg-violet-900/50 text-violet-300',
  MESSAGE_SENT: 'bg-purple-900/50 text-purple-300',
  INTERVIEW: 'bg-yellow-900/50 text-yellow-300',
  REJECTED: 'bg-red-900/50 text-red-300',
  OFFER: 'bg-green-900/50 text-green-300',
}
