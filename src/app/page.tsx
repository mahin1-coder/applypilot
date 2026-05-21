import Link from 'next/link'
import {
  Rocket, FileText, Briefcase, CheckCircle, ArrowRight, Bot, ShieldCheck, BarChart3,
} from 'lucide-react'

const FEATURES = [
  {
    icon: FileText,
    title: 'Resume Tailored Per Job',
    desc: "AI rewrites your resume bullets for each role using only what's on your actual resume. Jake's LaTeX format, ATS-optimized.",
  },
  {
    icon: Bot,
    title: 'Cover Letter in Seconds',
    desc: 'Specific, human-sounding cover letters. References the real company and role. Under 300 words. Never generic.',
  },
  {
    icon: Briefcase,
    title: 'Job Search + Import',
    desc: 'Search live jobs via Adzuna, or paste any job URL/description. AI extracts all the details for you.',
  },
  {
    icon: BarChart3,
    title: 'Match Score & Gap Analysis',
    desc: 'See how well you match each job from 0–100. Know exactly which skills to highlight or which gaps exist.',
  },
  {
    icon: CheckCircle,
    title: 'Application Dashboard',
    desc: 'Track every job from Found → Interview → Offer. Download tailored resumes and cover letters per job.',
  },
  {
    icon: ShieldCheck,
    title: 'Human in the Loop',
    desc: 'Nothing is submitted without your approval. No CAPTCHAs bypassed. No fake credentials. You stay in control.',
  },
]

const FLOW = [
  'Upload your base resume',
  'AI parses it into your profile',
  'Search or import target jobs',
  'AI scores your match per job',
  'Generate tailored resume + cover letter',
  'Review everything before applying',
  'Browser assistant pre-fills forms',
  'You confirm and submit manually',
  'AI drafts recruiter outreach message',
  'Dashboard tracks every application',
]

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      {/* Nav */}
      <nav className="border-b border-gray-800 bg-gray-950/80 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Rocket className="w-5 h-5 text-brand-400" />
            <span className="font-bold text-lg text-white">ApplyPilot AI</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm text-gray-400 hover:text-white transition px-3 py-1.5"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="text-sm bg-brand-600 hover:bg-brand-500 text-white px-4 py-2 rounded-lg font-medium transition"
            >
              Get started free
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-4xl mx-auto px-6 pt-24 pb-20 text-center">
        <div className="inline-flex items-center gap-2 bg-brand-900/30 border border-brand-800 text-brand-300 text-xs font-medium px-3 py-1 rounded-full mb-6">
          <Rocket className="w-3 h-3" />
          Human-in-the-loop job automation
        </div>
        <h1 className="text-5xl sm:text-6xl font-extrabold text-white tracking-tight leading-tight mb-6">
          Apply smarter.<br />
          <span className="text-brand-400">Not harder.</span>
        </h1>
        <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed">
          Upload your resume once. ApplyPilot tailors it for every job, writes the cover letter, scores your fit, and keeps your applications organized — without ever inventing anything about you.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/signup"
            className="flex items-center gap-2 bg-brand-600 hover:bg-brand-500 text-white px-6 py-3 rounded-xl font-semibold text-sm transition"
          >
            Start for free
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/login"
            className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-gray-300 px-6 py-3 rounded-xl font-semibold text-sm transition"
          >
            Sign in
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <h2 className="text-2xl font-bold text-white text-center mb-12">Everything you need to apply better</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div
              key={title}
              className="bg-gray-900 border border-gray-800 rounded-xl p-5 hover:border-gray-700 transition"
            >
              <div className="w-9 h-9 rounded-lg bg-brand-900/50 flex items-center justify-center mb-3">
                <Icon className="w-4 h-4 text-brand-400" />
              </div>
              <h3 className="font-semibold text-gray-200 mb-1.5">{title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-3xl mx-auto px-6 py-20">
        <h2 className="text-2xl font-bold text-white text-center mb-12">How it works</h2>
        <ol className="space-y-3">
          {FLOW.map((step, i) => (
            <li key={i} className="flex items-center gap-4 bg-gray-900 border border-gray-800 rounded-xl px-5 py-3.5">
              <span className="w-7 h-7 rounded-full bg-brand-600/20 border border-brand-700 text-brand-400 text-xs font-bold flex items-center justify-center shrink-0">
                {i + 1}
              </span>
              <span className="text-sm text-gray-300">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      {/* CTA */}
      <section className="max-w-2xl mx-auto px-6 py-20 text-center">
        <h2 className="text-3xl font-bold text-white mb-4">Ready to apply smarter?</h2>
        <p className="text-gray-400 mb-8">Free to use. No credit card. Upload your resume and go.</p>
        <Link
          href="/signup"
          className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-500 text-white px-8 py-3 rounded-xl font-semibold transition"
        >
          Get started free
          <ArrowRight className="w-4 h-4" />
        </Link>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-800 py-8">
        <p className="text-center text-xs text-gray-600">
          ApplyPilot AI never fabricates resume content, bypasses CAPTCHAs, or submits applications without your explicit confirmation.
        </p>
      </footer>
    </div>
  )
}
