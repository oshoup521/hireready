import { useState, useEffect, useRef } from 'react'
import { flushSync } from 'react-dom'
import Header from './components/Header.jsx'
import UploadSection from './components/UploadSection.jsx'
import ReportCard from './components/ReportCard.jsx'
import ResumeTextViewer from './components/ResumeTextViewer.jsx'
import ScoreHistory, { loadHistory, saveToHistory, clearHistory, deleteHistoryEntry } from './components/ScoreHistory.jsx'
import CompareMode from './components/CompareMode.jsx'
import CoachChat from './components/CoachChat.jsx'
import CoverLetterGenerator from './components/CoverLetterGenerator.jsx'
import BackendGate from './components/BackendGate.jsx'
import Hero from './components/Hero.jsx'
import AnalyzingState from './components/AnalyzingState.jsx'

// In production VITE_API_URL is the full Render URL.
// Locally it's empty — Vite's proxy forwards /analyze and /health to :8000.
const API_URL = import.meta.env.VITE_API_URL || ''

// Keep the mobile browser's address-bar colour in step with the theme
function syncThemeColor(theme) {
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', theme === 'light' ? '#fbfbfc' : '#08090a')
}


export default function App() {
  const [report, setReport] = useState(null)
  const [resumeFile, setResumeFile] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  // Whether the running analysis includes a JD (changes the step labels)
  const [loadingHasJd, setLoadingHasJd] = useState(true)
  const [error, setError] = useState(null)
  const [theme, setTheme] = useState('dark')
  // True while BackendGate is waiting for the Render backend to wake up
  const [appBlocked, setAppBlocked] = useState(!!API_URL)
  // Incrementing this key forces UploadSection to remount and reset its local state
  const [uploadKey, setUploadKey] = useState(0)
  // Incrementing this key forces the split-layout to remount, replaying the fade-in-up
  const [reportKey, setReportKey] = useState(0)
  const [history, setHistory] = useState(() => loadHistory())
  // The previous-run entry used by ScoreDiff (set when we have a new or restored report)
  const [previousEntry, setPreviousEntry] = useState(null)
  const [compareMode, setCompareMode] = useState(false)
  const [viewerCollapsed, setViewerCollapsed] = useState(
    () => window.matchMedia('(max-width: 900px)').matches
  )
  // Inline rewrite: { text, seq } — seq increments so same line can be re-sent
  const rewriteSeq = useRef(0)
  const [rewriteRequest, setRewriteRequest] = useState(null)

  function handleRewriteRequest(line) {
    rewriteSeq.current++
    setRewriteRequest({ text: line, seq: rewriteSeq.current })
  }

  // On mount — restore saved theme, or fall back to the OS preference
  useEffect(() => {
    const saved = localStorage.getItem('hireready-theme')
    const systemPreferred = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
    const initial = saved || systemPreferred
    setTheme(initial)
    document.body.className = initial
    syncThemeColor(initial)
  }, [])

  // Toggle between dark and light theme
  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark'
    const apply = () => {
      // flushSync so React paints the new icon inside the same transition frame
      flushSync(() => setTheme(next))
      document.body.className = next
      syncThemeColor(next)
    }
    localStorage.setItem('hireready-theme', next)
    // Cross-fade the whole page where the browser supports View Transitions
    if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      document.startViewTransition(apply)
    } else {
      apply()
    }
  }

  // Reset everything so the user can start a fresh analysis
  function resetAnalysis() {
    setReport(null)
    setResumeFile(null)
    setError(null)
    setPreviousEntry(null)
    setUploadKey((k) => k + 1)   // remounts UploadSection, clearing its file state
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Submit resume (and optionally JD/cover letter) to the backend.
  // jdPayload is null (ATS-only) | { file: File } | { text: string }
  async function analyzeResume(resumeFile, jdPayload = null, coverLetterFile = null, atsPreset = null) {
    setIsLoading(true)
    setLoadingHasJd(!!(jdPayload?.file || jdPayload?.text))
    setError(null)
    setReport(null)
    setResumeFile(resumeFile)

    try {
      const formData = new FormData()
      formData.append('resume', resumeFile)
      // Append JD only when provided. File wins over text when both are set.
      if (jdPayload?.file) {
        formData.append('jd', jdPayload.file)
      } else if (jdPayload?.text) {
        formData.append('jd_text', jdPayload.text)
      }
      if (coverLetterFile) formData.append('cover_letter', coverLetterFile)
      if (atsPreset) formData.append('ats_preset', atsPreset)

      const response = await fetch(`${API_URL}/analyze`, {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const err = await response.json().catch(() => ({}))
        throw new Error(err.detail || `Server error ${response.status}`)
      }

      const data = await response.json()
      setReport(data)
      // Capture the most recent previous run before prepending the new one
      const prevEntry = history[0] || null
      setPreviousEntry(prevEntry)
      // Persist to history
      const updated = saveToHistory(data, resumeFile.name)
      setHistory(updated)
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <>
      {/* Cold-start gate — blurs and blocks the app until the Render backend answers /health */}
      <BackendGate apiUrl={API_URL} onBlockingChange={setAppBlocked} />

      {/* Everything below is inert (no clicks, focus or typing) while the gate is up */}
      <div className="app-root" inert={appBlocked ? '' : undefined} aria-hidden={appBlocked || undefined}>
      {/* Header lives outside app-wrapper so the sticky glass spans the full viewport width */}
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        compareMode={compareMode}
        onToggleCompare={() => setCompareMode((c) => !c)}
        onLogoClick={() => {
          setCompareMode(false)
          resetAnalysis()
        }}
      />
    <div className={`app-wrapper${report ? ' app-wrapper--wide' : ''}`}>

      {/* Centering wrapper: keeps upload in viewport centre until report arrives,
          then slides it up to the top so the report can appear below */}
      {/* Compare mode — full-width, replaces the normal upload+report flow */}
      {compareMode && (
        <CompareMode apiUrl={API_URL} onBack={() => setCompareMode(false)} />
      )}

      {/* Headline — only before the first report, outside compare mode */}
      {!compareMode && !report && <Hero />}

      <div className={`upload-centering-wrapper${report ? ' upload-centering-wrapper--has-report' : ''}${compareMode ? ' upload-centering-wrapper--hidden' : ''}`}>
        <UploadSection
          key={uploadKey}
          onAnalyze={analyzeResume}
          onReset={resetAnalysis}
          hasReport={!!report}
          isLoading={isLoading}
          error={error}
        />
      </div>

      {/* Step list + report skeleton while /analyze is running */}
      {!compareMode && isLoading && <AnalyzingState hasJd={loadingHasJd} />}

      {/* Score history — shown when there are saved runs */}
      {!compareMode && history.length > 0 && (
        <ScoreHistory
          entries={history}
          onRestore={(savedReport, entryId) => {
            // Find the entry just before this one in history to show the diff
            const idx = history.findIndex((e) => e.id === entryId)
            const prev = idx >= 0 ? history[idx + 1] || null : null
            setPreviousEntry(prev)

            // Step 1 — snap viewport to top and clear any existing report.
            window.scrollTo(0, 0)
            setReport(null)

            // Step 2 — in the next animation frame React has already painted
            //   the "no-report / upload-centered" state.  Setting the report
            //   now triggers the --has-report class change and the 0.55s
            //   slide-up CSS transition plays exactly as it does after analyze.
            requestAnimationFrame(() => {
              setReport(savedReport)
              setReportKey((k) => k + 1)
            })
          }}
          onDelete={(id) => setHistory(deleteHistoryEntry(id))}
          onClear={() => {
            clearHistory()
            setHistory([])
            setReport(null)
          }}
        />
      )}

      {!compareMode && report && (
        <>
          <div key={reportKey} className={`split-layout fade-in-up${viewerCollapsed ? ' split-layout--viewer-hidden' : ''}`}>
            <div className="split-left">
              <ResumeTextViewer
                report={report}
                collapsed={viewerCollapsed}
                onToggle={() => setViewerCollapsed(c => !c)}
                onRewriteRequest={handleRewriteRequest}
              />
            </div>
            <div className="split-right">
              <ReportCard report={report} previousEntry={previousEntry} />
            </div>
          </div>
          {/* Resume Coach — remounts on each new report so chat history resets */}
          <CoachChat
            key={`coach-${reportKey}`}
            report={report}
            apiUrl={API_URL}
            rewriteRequest={rewriteRequest}
            onRewriteHandled={() => setRewriteRequest(null)}
          />
          {/* Cover Letter Generator */}
          <CoverLetterGenerator report={report} apiUrl={API_URL} />
        </>
      )}
    </div>
      </div>
    </>
  )
}
