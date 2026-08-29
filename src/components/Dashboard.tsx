import type { BusinessAnalysis, InsightBlock } from '../types'
import { formatDays, formatMMK, formatPercent } from '../lib/format'
import { healthBadge, healthLabel, healthTone } from '../lib/healthUi'

interface DashboardProps {
  analysis: BusinessAnalysis
  onRestart: () => void
  onEdit: () => void
  onOpenCopilot: () => void
}

export function Dashboard({ analysis, onRestart, onEdit, onOpenCopilot }: DashboardProps) {
  const { input, metrics, healthScore, healthLevel } = analysis

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="animate-fade-up mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs tracking-[0.16em] text-muted uppercase">
            AI Business Dashboard
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            {input.businessName}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {input.industry} · {input.employees} employees · Goal: {input.mainGoal}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onOpenCopilot}
            className="h-10 rounded-lg bg-accent px-4 text-sm font-semibold text-ink transition hover:bg-accent-dim"
          >
            Open Business Copilot
          </button>
          <button
            type="button"
            onClick={onEdit}
            className="h-10 rounded-lg border border-line bg-panel px-4 text-sm font-medium transition hover:border-accent/40"
          >
            Edit snapshot
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="h-10 rounded-lg border border-line bg-panel px-4 text-sm font-medium transition hover:border-accent/40"
          >
            New analysis
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <div className="rounded-2xl border border-line bg-panel/80 p-5">
          <p className="text-xs tracking-wide text-muted uppercase">
            Overall Business Health
          </p>
          <div className="mt-5 flex flex-col items-center">
            <div
              className="score-ring relative grid h-36 w-36 place-items-center rounded-full"
              style={{ ['--score' as string]: healthScore }}
            >
              <div className="grid h-[7.25rem] w-[7.25rem] place-items-center rounded-full bg-panel">
                <div className="text-center">
                  <p className="font-display text-4xl font-extrabold tracking-tight">
                    {healthScore}
                  </p>
                  <p className="text-xs text-muted">/ 100</p>
                </div>
              </div>
            </div>
            <span
              className={`mt-4 rounded-full border px-3 py-1 text-xs font-semibold ${healthBadge(healthLevel)}`}
            >
              {healthLabel(healthLevel)}
            </span>
            <p className="mt-3 text-center text-xs leading-relaxed text-muted">
              A planning signal for your business — not a bank credit score.
            </p>
          </div>

          <div className="mt-6 space-y-2 border-t border-line pt-4">
            <MetricRow label="Monthly profit" value={formatMMK(metrics.monthlyProfit)} />
            <MetricRow
              label="Profit margin"
              value={formatPercent(metrics.profitMargin)}
            />
            <MetricRow
              label="Expense / revenue"
              value={formatPercent(metrics.expenseRatio)}
            />
            <MetricRow
              label="Cash runway"
              value={formatDays(metrics.cashRunwayDays)}
            />
            <MetricRow
              label="Receivables ratio"
              value={formatPercent(metrics.receivablesRatio)}
            />
          </div>
        </div>

        <div className="grid gap-4">
          <div className="grid gap-4 md:grid-cols-2">
            <InsightCard block={analysis.financialHealth} />
            <InsightCard block={analysis.priorityRisk} />
            <InsightCard block={analysis.growthOpportunity} />
            <InsightCard block={analysis.financialReadiness} />
          </div>

          <div className="rounded-2xl border border-line bg-panel/80 p-5">
            <h2 className="font-display text-lg font-bold">
              Prioritized action plan
            </h2>
            <p className="mt-1 text-sm text-muted">
              Three practical moves matched to your snapshot and goal.
            </p>
            <ol className="mt-4 space-y-3">
              {analysis.actions.map((action) => (
                <li
                  key={action.priority}
                  className="flex gap-3 rounded-xl border border-line bg-ink-2/50 p-3.5"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent/15 font-display text-sm font-bold text-accent">
                    {action.priority}
                  </span>
                  <div>
                    <p className="font-semibold leading-snug">{action.title}</p>
                    <p className="mt-1 text-sm text-muted">{action.why}</p>
                    <p className={`mt-1 text-xs ${healthTone('stable')}`}>
                      Impact: {action.impact}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-line bg-panel/80 p-5 sm:flex sm:items-center sm:justify-between sm:gap-6">
        <div>
          <h2 className="font-display text-lg font-bold">Business Copilot</h2>
          <p className="mt-1 max-w-xl text-sm text-muted">
            Ask personalized questions about cash, expansion, and priorities —
            grounded in this snapshot. Continues in a dedicated chat workspace
            with conversation history.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenCopilot}
          className="mt-4 inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-accent px-5 text-sm font-semibold text-ink transition hover:bg-accent-dim sm:mt-0"
        >
          Ask Business Copilot
        </button>
      </div>

      <p className="mt-6 text-center text-xs leading-relaxed text-muted/80">
        {analysis.disclaimer}
      </p>
    </section>
  )
}

function MetricRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-muted">{label}</span>
      <span className="font-semibold tabular-nums">{value}</span>
    </div>
  )
}

function InsightCard({ block }: { block: InsightBlock }) {
  const severity = block.severity ?? 'stable'
  return (
    <article className="rounded-2xl border border-line bg-panel/80 p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-display text-base font-bold">{block.title}</h2>
        <span
          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${healthBadge(severity)}`}
        >
          {healthLabel(severity)}
        </span>
      </div>
      <p className="mt-3 text-sm font-medium leading-snug">{block.summary}</p>
      <p className="mt-2 text-sm leading-relaxed text-muted">{block.detail}</p>
    </article>
  )
}
