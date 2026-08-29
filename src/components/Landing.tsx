interface LandingProps {
  onAnalyze: () => void
  onDemo: () => void
}

export function Landing({ onAnalyze, onDemo }: LandingProps) {
  return (
    <section className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-6xl flex-col justify-center px-4 py-12 sm:px-6 sm:py-16">
      <div className="animate-fade-up grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <div>
          <p className="mb-4 font-display text-sm font-semibold tracking-[0.18em] text-accent uppercase">
            SME Compass
          </p>
          <h1 className="font-display text-[2.35rem] leading-[1.05] font-extrabold tracking-tight text-text sm:text-5xl lg:text-[3.4rem]">
            Know Your Business.
            <span className="mt-1 block text-accent">Decide With Confidence.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Turn a simple business snapshot into clear health insights, risks,
            growth opportunities, and a practical action plan — designed for SME
            owners in Myanmar.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onAnalyze}
              className="inline-flex h-12 items-center justify-center rounded-xl bg-accent px-6 font-semibold text-ink transition hover:bg-accent-dim"
            >
              Analyze My Business
            </button>
            <button
              type="button"
              onClick={onDemo}
              className="inline-flex h-12 items-center justify-center rounded-xl border border-line bg-panel/70 px-6 font-semibold text-text transition hover:border-accent/40 hover:bg-panel"
            >
              Try Demo Business
            </button>
          </div>

          <p className="mt-6 max-w-md text-xs leading-relaxed text-muted/80">
            Educational insights only — not banking advice, credit approval, or a
            real credit score.
          </p>
        </div>

        <div
          className="relative overflow-hidden rounded-2xl border border-line bg-panel/80 p-5 shadow-[0_0_0_1px_rgba(45,212,191,0.04)] sm:p-6"
          style={{ animationDelay: '120ms' }}
        >
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-xs tracking-wide text-muted uppercase">Preview</p>
              <p className="font-display text-lg font-bold">Business Health Pulse</p>
            </div>
            <span className="rounded-full border border-accent/25 bg-accent/10 px-2.5 py-1 text-xs text-accent">
              Demo-ready
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <PreviewMetric label="Health Score" value="62" hint="Needs attention" />
            <PreviewMetric label="Monthly Profit" value="900K" hint="20% margin" />
            <PreviewMetric label="Cash Runway" value="~10 days" hint="Watch closely" />
            <PreviewMetric label="Receivables" value="800K" hint="Collectible cash" />
          </div>

          <div className="mt-4 rounded-xl border border-line/80 bg-ink-2/70 p-4">
            <p className="text-xs text-muted uppercase tracking-wide">Top action</p>
            <p className="mt-1 text-sm font-medium leading-snug">
              Follow up on outstanding payments, then rebuild a 30-day cash buffer
              before expanding.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

function PreviewMetric({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint: string
}) {
  return (
    <div className="rounded-xl border border-line bg-ink-2/60 p-3.5">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-display text-xl font-bold tracking-tight">{value}</p>
      <p className="mt-0.5 text-xs text-muted">{hint}</p>
    </div>
  )
}
