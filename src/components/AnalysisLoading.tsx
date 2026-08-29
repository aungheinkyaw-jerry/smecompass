import { useEffect, useState } from 'react'

const STAGES = [
  'Analyzing financial health',
  'Identifying potential risks',
  'Discovering growth opportunities',
  'Building your action plan',
]

interface AnalysisLoadingProps {
  businessName: string
  onComplete: () => void
}

export function AnalysisLoading({ businessName, onComplete }: AnalysisLoadingProps) {
  const [stage, setStage] = useState(0)

  useEffect(() => {
    const timers = [
      window.setTimeout(() => setStage(1), 700),
      window.setTimeout(() => setStage(2), 1400),
      window.setTimeout(() => setStage(3), 2100),
      window.setTimeout(() => onComplete(), 2900),
    ]
    return () => timers.forEach(clearTimeout)
  }, [onComplete])

  return (
    <section className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <div className="animate-fade-up w-full rounded-2xl border border-line bg-panel/80 p-8">
        <div className="mx-auto mb-6 grid h-14 w-14 place-items-center rounded-full border border-accent/30 bg-accent/10">
          <span className="h-3 w-3 animate-pulse-soft rounded-full bg-accent" />
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight">
          Analyzing {businessName}
        </h1>
        <p className="mt-2 text-sm text-muted">
          Calculating metrics and preparing clear, practical insights…
        </p>

        <div className="mt-8 space-y-3 text-left">
          {STAGES.map((label, i) => {
            const active = i === stage
            const done = i < stage
            return (
              <div
                key={label}
                className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 transition ${
                  active
                    ? 'border-accent/35 bg-accent/10 text-text'
                    : done
                      ? 'border-line bg-ink-2/50 text-muted'
                      : 'border-transparent text-muted/50'
                }`}
              >
                <span
                  className={`grid h-6 w-6 place-items-center rounded-full text-xs font-semibold ${
                    done
                      ? 'bg-accent text-ink'
                      : active
                        ? 'border border-accent text-accent'
                        : 'border border-line'
                  }`}
                >
                  {done ? '✓' : i + 1}
                </span>
                <span className="text-sm font-medium">{label}</span>
              </div>
            )
          })}
        </div>

        <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-accent transition-all duration-700"
            style={{ width: `${((stage + 1) / STAGES.length) * 100}%` }}
          />
        </div>
      </div>
    </section>
  )
}
