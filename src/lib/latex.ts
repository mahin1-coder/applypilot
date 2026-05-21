import { execSync } from 'child_process'
import fs from 'fs'
import path from 'path'
import os from 'os'
import { v4 as uuidv4 } from 'uuid'
import { saveFile } from './storage'

/**
 * Compile a LaTeX string to PDF.
 * Returns the URL of the saved PDF, or null if pdflatex is not available.
 */
export async function compileLaTeX(
  latexContent: string,
  filename = 'resume'
): Promise<string | null> {
  if (!isPdflatexAvailable()) {
    console.warn('pdflatex not found — skipping PDF compilation. Install TeX Live or MiKTeX.')
    return null
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'applypilot-'))
  const texFile = path.join(tmpDir, `${filename}.tex`)
  const pdfFile = path.join(tmpDir, `${filename}.pdf`)

  try {
    fs.writeFileSync(texFile, latexContent, 'utf-8')

    // Run pdflatex twice to resolve references
    const cmd = `pdflatex -interaction=nonstopmode -output-directory="${tmpDir}" "${texFile}"`
    execSync(cmd, { stdio: 'pipe', timeout: 30_000 })
    execSync(cmd, { stdio: 'pipe', timeout: 30_000 })

    if (!fs.existsSync(pdfFile)) return null

    const pdfBuffer = fs.readFileSync(pdfFile)
    const url = await saveFile(pdfBuffer, `${filename}.pdf`, 'pdfs')
    return url
  } catch (err) {
    console.error('LaTeX compilation error:', err)
    return null
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  }
}

function isPdflatexAvailable(): boolean {
  try {
    execSync('pdflatex --version', { stdio: 'pipe', timeout: 3_000 })
    return true
  } catch {
    return false
  }
}

/**
 * Escape special LaTeX characters in user-supplied text.
 */
export function escapeLaTeX(text: string): string {
  return text
    .replace(/\\/g, '\\textbackslash{}')
    .replace(/&/g, '\\&')
    .replace(/%/g, '\\%')
    .replace(/\$/g, '\\$')
    .replace(/#/g, '\\#')
    .replace(/_/g, '\\_')
    .replace(/\{/g, '\\{')
    .replace(/\}/g, '\\}')
    .replace(/~/g, '\\textasciitilde{}')
    .replace(/\^/g, '\\textasciicircum{}')
}
