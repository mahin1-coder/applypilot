/**
 * ApplyPilot AI — Browser Autofill Script
 *
 * Usage:
 *   npx ts-node scripts/autofill.ts --applicationId <id>
 *
 * What it does:
 *   1. Fetches the application + tailored resume + profile from the local API
 *   2. Opens a Chromium browser (non-headless so you can watch and control it)
 *   3. Navigates to the job's application URL
 *   4. Attempts to fill common form fields (name, email, phone, LinkedIn, GitHub)
 *   5. Pauses and waits for YOUR manual review and submission
 *   6. NEVER submits the form automatically — you click Submit yourself
 *
 * Safety:
 *   - No CAPTCHA bypass attempted
 *   - Browser stays open until you close it
 *   - Playwright "slow-mo" is enabled so you can follow along
 */

import { chromium } from 'playwright'

const BASE_URL = process.env.APPLYPILOT_URL ?? 'http://localhost:3000'
const SESSION_COOKIE = process.env.APPLYPILOT_SESSION_COOKIE ?? ''

async function main() {
  const args = process.argv.slice(2)
  const appIdFlag = args.indexOf('--applicationId')
  if (appIdFlag === -1 || !args[appIdFlag + 1]) {
    console.error('Usage: npx ts-node scripts/autofill.ts --applicationId <id>')
    process.exit(1)
  }
  const applicationId = args[appIdFlag + 1]

  // ── 1. Fetch application data ───────────────────────────────────────────────
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (SESSION_COOKIE) headers['Cookie'] = `next-auth.session-token=${SESSION_COOKIE}`

  const res = await fetch(`${BASE_URL}/api/applications/${applicationId}`, { headers })
  if (!res.ok) {
    console.error(`Failed to fetch application ${applicationId}: ${res.status}`)
    process.exit(1)
  }

  const app = await res.json() as {
    jobPosting: { applicationUrl?: string; title: string; company: string }
    tailoredResume?: { plainText?: string }
  }

  const profileRes = await fetch(`${BASE_URL}/api/profile`, { headers })
  const profileData = profileRes.ok ? await profileRes.json() : {}
  const profile = profileData.profile ?? {}

  const applicationUrl = app.jobPosting.applicationUrl
  if (!applicationUrl) {
    console.error('No application URL found for this job. Open the job page and add one.')
    process.exit(1)
  }

  console.log(`\n ApplyPilot Autofill`)
  console.log(`  Role    : ${app.jobPosting.title} @ ${app.jobPosting.company}`)
  console.log(`  URL     : ${applicationUrl}`)
  console.log(`  Profile : ${profile.fullName ?? '(no profile)'}\n`)
  console.log('Opening browser... Fill out the form, then submit it yourself.\n')

  // ── 2. Launch browser (visible, slow-mo) ───────────────────────────────────
  const browser = await chromium.launch({
    headless: false,
    slowMo: 80,
    args: ['--start-maximized'],
  })

  const context = await browser.newContext({
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
    viewport: null,
  })

  const page = await context.newPage()
  await page.goto(applicationUrl, { waitUntil: 'domcontentloaded', timeout: 30_000 })

  console.log('Page loaded. Attempting to fill common fields…')

  // ── 3. Helper: try to fill a field by common label/name/placeholder patterns
  async function tryFill(patterns: string[], value: string | undefined) {
    if (!value) return false
    for (const pattern of patterns) {
      const lower = pattern.toLowerCase()
      try {
        // Try label text
        const byLabel = page.getByLabel(new RegExp(lower, 'i')).first()
        if (await byLabel.isVisible({ timeout: 500 })) {
          await byLabel.fill(value)
          console.log(`  ✓ Filled "${pattern}" → "${value.slice(0, 40)}"`)
          return true
        }
      } catch { /* ignore */ }

      try {
        // Try name/placeholder attribute
        const byAttr = page.locator(`input[name*="${lower}"], input[placeholder*="${lower}"]`).first()
        if (await byAttr.isVisible({ timeout: 500 })) {
          await byAttr.fill(value)
          console.log(`  ✓ Filled attr "${pattern}" → "${value.slice(0, 40)}"`)
          return true
        }
      } catch { /* ignore */ }
    }
    return false
  }

  // ── 4. Fill common fields ───────────────────────────────────────────────────
  await tryFill(['first name', 'firstname', 'first_name', 'fname'], profile.fullName?.split(' ')[0])
  await tryFill(['last name', 'lastname', 'last_name', 'lname', 'surname'], profile.fullName?.split(' ').slice(1).join(' '))
  await tryFill(['full name', 'name'], profile.fullName)
  await tryFill(['email', 'e-mail'], profile.email)
  await tryFill(['phone', 'mobile', 'telephone'], profile.phone)
  await tryFill(['linkedin', 'linked in', 'linkedin url'], profile.linkedIn)
  await tryFill(['github', 'github url'], profile.github)
  await tryFill(['portfolio', 'website', 'personal url'], profile.portfolio)
  await tryFill(['city', 'location'], profile.location?.split(',')[0])

  // Try to fill a cover letter textarea if one exists
  if (app.tailoredResume?.plainText) {
    try {
      const textarea = page.locator('textarea').first()
      if (await textarea.isVisible({ timeout: 1000 })) {
        // Don't auto-fill resume textarea — just log a hint
        console.log('\n  ℹ  A textarea was found. If it asks for your resume or cover letter,')
        console.log('     copy the text from the Applications page and paste it manually.')
      }
    } catch { /* ignore */ }
  }

  // ── 5. Wait for manual completion ──────────────────────────────────────────
  console.log('\n' + '─'.repeat(60))
  console.log('  REVIEW THE FORM — then submit it yourself.')
  console.log('  ApplyPilot will NEVER click Submit for you.')
  console.log('  Close the browser window when you\'re done.')
  console.log('─'.repeat(60) + '\n')

  // Keep the process alive until the browser is closed
  await page.waitForEvent('close', { timeout: 0 }).catch(() => {})
  await browser.close()

  console.log('Browser closed. Remember to update the application status in ApplyPilot.')
}

main().catch((err) => {
  console.error('Autofill error:', err)
  process.exit(1)
})
