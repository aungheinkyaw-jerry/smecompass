import type { ReactNode } from 'react'
import type { AppStep } from '../types'

interface ShellProps {
  children: ReactNode
  compact?: boolean
  onHome?: () => void
  activeStep?: AppStep
  onNavigateInsights?: () => void
  onNavigateCopilot?: () => void
  hasInsights?: boolean
  rightSlot?: ReactNode
}

export function AppShell({
  children,
  compact,
  onHome,
  activeStep,
  onNavigateInsights,
  onNavigateCopilot,
  hasInsights,
  rightSlot,
}: ShellProps) {
  const showAppNav =
    activeStep === 'dashboard' ||
    activeStep === 'copilot' ||
    activeStep === 'form' ||
    activeStep === 'loading'

  return (
    <div className="relative min-h-dvh overflow-x-hidden bg-ink text-text">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(900px 480px at 12% -10%, rgba(45,212,191,0.12), transparent 55%), radial-gradient(700px 420px at 90% 0%, rgba(56,120,180,0.10), transparent 50%), linear-gradient(180deg, #0c111a 0%, #070a0f 100%)',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(36,48,68,0.35) 1px, transparent 1px), linear-gradient(90deg, rgba(36,48,68,0.35) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage:
            'radial-gradient(ellipse at center, black 20%, transparent 75%)',
        }}
      />

      <header className="relative z-10 border-b border-line/60 bg-ink/40 backdrop-blur-md">
        <div
          className={`mx-auto flex items-center justify-between gap-3 px-4 sm:px-6 ${compact ? 'h-14 max-w-6xl' : 'h-16 max-w-6xl'}`}
        >
          <button
            type="button"
            onClick={onHome}
            className="group flex shrink-0 items-center gap-2.5 text-left"
            aria-label="SME Compass home"
          >
            <span className="grid h-8 w-8 place-items-center rounded-lg border border-accent/30 bg-panel text-accent">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
                <path
                  d="M2.5 12.5 L8 3.5 L13.5 12.5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="8" cy="10.2" r="1.4" fill="currentColor" />
              </svg>
            </span>
            <span>
              <span className="block font-display text-[15px] font-bold tracking-tight transition-colors group-hover:text-accent">
                SME Compass
              </span>
              <span className="hidden text-[11px] text-muted sm:block">
                AI Business Co-Pilot
              </span>
            </span>
          </button>

          {showAppNav && (
            <nav className="flex items-center gap-1 rounded-xl border border-line bg-panel/70 p-1">
              <NavButton
                label="Insights"
                active={activeStep === 'dashboard' || activeStep === 'form' || activeStep === 'loading'}
                onClick={onNavigateInsights}
                disabled={!hasInsights && activeStep !== 'form' && activeStep !== 'loading'}
              />
              <NavButton
                label="Business Copilot"
                active={activeStep === 'copilot'}
                onClick={onNavigateCopilot}
              />
            </nav>
          )}

          {rightSlot}
        </div>
      </header>

      <main className="relative z-10">{children}</main>
    </div>
  )
}

function NavButton({
  label,
  active,
  onClick,
  disabled,
}: {
  label: string
  active?: boolean
  onClick?: () => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition sm:px-3 sm:text-sm ${
        active
          ? 'bg-accent/15 text-accent'
          : 'text-muted hover:text-text'
      } disabled:cursor-not-allowed disabled:opacity-40`}
    >
      {label}
    </button>
  )
}
