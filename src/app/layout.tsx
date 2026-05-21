import type { Metadata } from 'next'
import { Toaster } from 'react-hot-toast'
import SessionProvider from '@/components/providers/session-provider'
import './globals.css'

export const metadata: Metadata = {
  title: 'ApplyPilot AI — Job Application Automation',
  description:
    'Tailor your resume, generate cover letters, and track applications with AI. Human-in-the-loop job automation.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body>
        <SessionProvider>
          {children}
          <Toaster
            position="top-right"
            toastOptions={{
              style: {
                background: '#1f2937',
                color: '#f9fafb',
                border: '1px solid #374151',
              },
              success: { iconTheme: { primary: '#6470f3', secondary: '#fff' } },
            }}
          />
        </SessionProvider>
      </body>
    </html>
  )
}
