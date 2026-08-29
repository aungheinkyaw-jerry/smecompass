import { useCallback, useState } from 'react'
import type { AppStep, BusinessAnalysis, BusinessInput } from './types'
import { analyzeBusiness } from './lib/analysis'
import { DEMO_BUSINESS } from './lib/demo'
import { AppShell } from './components/AppShell'
import { Landing } from './components/Landing'
import { BusinessForm } from './components/BusinessForm'
import { AnalysisLoading } from './components/AnalysisLoading'
import { Dashboard } from './components/Dashboard'

export default function App() {
  const [step, setStep] = useState<AppStep>('landing')
  const [draft, setDraft] = useState<BusinessInput | null>(null)
  const [analysis, setAnalysis] = useState<BusinessAnalysis | null>(null)

  const goHome = () => {
    setStep('landing')
    setDraft(null)
    setAnalysis(null)
  }

  const startAnalyze = () => {
    setDraft(null)
    setStep('form')
  }

  const startDemo = () => {
    setDraft(DEMO_BUSINESS)
    setAnalysis(analyzeBusiness(DEMO_BUSINESS))
    setStep('loading')
  }

  const handleFormSubmit = (data: BusinessInput) => {
    setDraft(data)
    setAnalysis(analyzeBusiness(data))
    setStep('loading')
  }

  const handleLoadingComplete = useCallback(() => {
    setStep('dashboard')
  }, [])

  return (
    <AppShell
      compact={step !== 'landing'}
      onHome={goHome}
      rightSlot={
        step === 'landing' ? (
          <button
            type="button"
            onClick={startDemo}
            className="hidden h-9 items-center rounded-lg border border-line bg-panel px-3 text-sm font-medium text-muted transition hover:border-accent/40 hover:text-text sm:inline-flex"
          >
            Try demo
          </button>
        ) : step === 'dashboard' ? (
          <span className="text-xs text-muted">Insights ready</span>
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
          onRestart={goHome}
          onEdit={() => setStep('form')}
        />
      )}
    </AppShell>
  )
}
