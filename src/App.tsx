import { useCallback, useEffect, useState } from 'react'
import type { AppStep, BusinessAnalysis, BusinessInput } from './types'
import { analyzeBusiness } from './lib/analysis'
import { DEMO_BUSINESS } from './lib/demo'
import { persistBusinessSnapshot } from './services/businessStore'
import { AppShell } from './components/AppShell'
import { Landing } from './components/Landing'
import { BusinessForm } from './components/BusinessForm'
import { AnalysisLoading } from './components/AnalysisLoading'
import { Dashboard } from './components/Dashboard'
import { BusinessCopilot } from './components/BusinessCopilot'

export default function App() {
  const [step, setStep] = useState<AppStep>('landing')
  const [draft, setDraft] = useState<BusinessInput | null>(null)
  const [analysis, setAnalysis] = useState<BusinessAnalysis | null>(null)

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [step])

  const goHome = () => {
    setStep('landing')
  }

  const startAnalyze = () => {
    setDraft(null)
    setStep('form')
  }

  const startDemo = () => {
    const next = analyzeBusiness(DEMO_BUSINESS)
    setDraft(DEMO_BUSINESS)
    setAnalysis(next)
    persistBusinessSnapshot(next)
    setStep('loading')
  }

  const handleFormSubmit = (data: BusinessInput) => {
    const next = analyzeBusiness(data)
    setDraft(data)
    setAnalysis(next)
    persistBusinessSnapshot(next)
    setStep('loading')
  }

  const handleLoadingComplete = useCallback(() => {
    setStep('dashboard')
  }, [])

  const goInsights = () => {
    if (analysis) setStep('dashboard')
    else setStep('form')
  }

  const goCopilot = () => setStep('copilot')

  return (
    <AppShell
      compact={step !== 'landing'}
      onHome={goHome}
      activeStep={step}
      hasInsights={Boolean(analysis)}
      onNavigateInsights={goInsights}
      onNavigateCopilot={goCopilot}
      rightSlot={
        step === 'landing' ? (
          <button
            type="button"
            onClick={startDemo}
            className="hidden h-9 items-center rounded-lg border border-line bg-panel px-3 text-sm font-medium text-muted transition hover:border-accent/40 hover:text-text sm:inline-flex"
          >
            Try demo
          </button>
        ) : null
      }
    >
      {step === 'landing' && (
        <Landing onAnalyze={startAnalyze} onDemo={startDemo} />
      )}
      {step === 'form' && (
        <BusinessForm
          initial={draft}
          onSubmit={handleFormSubmit}
          onBack={goHome}
        />
      )}
      {step === 'loading' && draft && (
        <AnalysisLoading
          businessName={draft.businessName}
          onComplete={handleLoadingComplete}
        />
      )}
      {step === 'dashboard' && analysis && (
        <Dashboard
          analysis={analysis}
          onRestart={() => {
            setDraft(null)
            setAnalysis(null)
            setStep('landing')
          }}
          onEdit={() => setStep('form')}
          onOpenCopilot={goCopilot}
        />
      )}
      {step === 'copilot' && (
        <BusinessCopilot
          analysis={analysis}
          onNeedCheckIn={startAnalyze}
          onOpenInsights={goInsights}
          onAnalysisUpdated={(next) => {
            setAnalysis(next)
            setDraft(next.input)
          }}
        />
      )}
    </AppShell>
  )
}
