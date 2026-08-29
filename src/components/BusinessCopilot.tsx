import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import type { BusinessAnalysis, Conversation, Message } from '../types'
import {
  createConversation,
  listConversations,
  listMessages,
  loadConversationHistory,
} from '../services/conversationStore'
import { getLatestAnalysis, getLatestBusinessProfile } from '../services/businessStore'
import {
  formatContextSummary,
  getSuggestedQuestions,
  sendMessage,
  type AiMode,
  buildBusinessContext,
} from '../services/aiService'

interface BusinessCopilotProps {
  analysis: BusinessAnalysis | null
  onNeedCheckIn: () => void
  onOpenInsights: () => void
  onAnalysisUpdated?: (analysis: BusinessAnalysis) => void
}

function formatConvDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function BusinessCopilot({
  analysis,
  onNeedCheckIn,
  onOpenInsights,
  onAnalysisUpdated,
}: BusinessCopilotProps) {
  const latestStored = getLatestAnalysis()
  const activeAnalysis = analysis ?? latestStored?.analysis ?? null
  const profile = getLatestBusinessProfile()

  const [conversations, setConversations] = useState<Conversation[]>(() =>
    listConversations(),
  )
  const [activeId, setActiveId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState<AiMode>('demo')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const endRef = useRef<HTMLDivElement>(null)

  const suggestions = useMemo(
    () => getSuggestedQuestions(activeAnalysis),
    [activeAnalysis],
  )

  const contextLine = useMemo(() => {
    if (!activeAnalysis) return null
    return formatContextSummary(buildBusinessContext(activeAnalysis))
  }, [activeAnalysis])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages, busy])

  function refreshConversations() {
    setConversations(listConversations())
  }

  function openConversation(id: string) {
    const loaded = loadConversationHistory(id)
    if (!loaded) return
    setActiveId(id)
    setMessages(loaded.messages)
    setSidebarOpen(false)
  }

  function startNewConversation() {
    if (!activeAnalysis) {
      onNeedCheckIn()
      return
    }
    const conv = createConversation({
      businessProfileId: profile?.id ?? latestStored?.businessProfileId ?? null,
      analysisId: latestStored?.id ?? null,
    })
    refreshConversations()
    setActiveId(conv.id)
    setMessages([])
    setSidebarOpen(false)
  }

  async function handleSend(question: string) {
    if (!activeAnalysis || busy) return
    const trimmed = question.trim()
    if (!trimmed) return

    let conversationId = activeId
    if (!conversationId) {
      const conv = createConversation({
        businessProfileId: profile?.id ?? latestStored?.businessProfileId ?? null,
        analysisId: latestStored?.id ?? null,
      })
      conversationId = conv.id
      setActiveId(conv.id)
      refreshConversations()
    }

    setInput('')
    setBusy(true)
    try {
      const result = await sendMessage({
        conversationId,
        question: trimmed,
        analysis: activeAnalysis,
        priorMessages: messages,
      })
      setMode(result.mode)
      setMessages(listMessages(conversationId))
      refreshConversations()
      if (result.refreshedAnalysis) {
        onAnalysisUpdated?.(result.refreshedAnalysis)
      }
    } finally {
      setBusy(false)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void handleSend(input)
  }

  if (!activeAnalysis) {
    return (
      <section className="mx-auto flex min-h-[calc(100dvh-3.5rem)] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
        <div className="rounded-2xl border border-line bg-panel/80 p-8">
          <p className="text-xs tracking-[0.16em] text-accent uppercase">
            Business Copilot
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            Complete a check-in first
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Business Copilot personalizes answers using your latest business
            snapshot and insights. Run a quick check-in to get started.
          </p>
          <button
            type="button"
            onClick={onNeedCheckIn}
            className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-accent px-5 font-semibold text-ink transition hover:bg-accent-dim"
          >
            Go to Business Check-In
          </button>
        </div>
      </section>
    )
  }

  const isWelcome = messages.length === 0

  return (
    <section className="relative mx-auto flex min-h-[calc(100dvh-3.5rem)] max-w-6xl flex-col px-0 sm:h-[calc(100dvh-3.5rem)] sm:px-4 sm:py-4">
      <div className="relative flex min-h-[calc(100dvh-3.5rem)] flex-1 overflow-hidden border-line bg-panel/60 sm:min-h-0 sm:rounded-2xl sm:border">
        {/* Sidebar */}
        <aside
          className={`absolute inset-y-0 left-0 z-20 flex w-[min(280px,85vw)] flex-col border-r border-line bg-ink-2 transition-transform duration-200 sm:static sm:z-0 sm:w-[280px] sm:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="border-b border-line p-3 sm:p-4">
            <p className="mb-2 font-display text-sm font-bold tracking-tight">
              Business Copilot
            </p>
            <button
              type="button"
              onClick={startNewConversation}
              className="flex h-10 w-full items-center justify-center rounded-xl bg-accent text-sm font-semibold text-ink transition hover:bg-accent-dim"
            >
              New conversation
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-2">
            {conversations.length === 0 ? (
              <p className="px-2 py-4 text-center text-xs text-muted">
                No conversations yet
              </p>
            ) : (
              <ul className="space-y-1">
                {conversations.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => openConversation(c.id)}
                      className={`w-full rounded-xl px-3 py-2.5 text-left transition ${
                        activeId === c.id
                          ? 'bg-accent/10 border border-accent/30'
                          : 'border border-transparent hover:bg-panel'
                      }`}
                    >
                      <span className="line-clamp-1 text-sm font-medium">
                        {c.title}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-muted">
                        {formatConvDate(c.updatedAt)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="border-t border-line p-3">
            <button
              type="button"
              onClick={onOpenInsights}
              className="w-full rounded-lg border border-line px-3 py-2 text-left text-xs text-muted transition hover:border-accent/35 hover:text-text"
            >
              ← Back to Insights
            </button>
          </div>
        </aside>

        {sidebarOpen && (
          <button
            type="button"
            aria-label="Close sidebar"
            className="absolute inset-0 z-10 bg-ink/60 sm:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main chat */}
        <div className="relative flex min-w-0 flex-1 flex-col bg-ink/40">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  className="grid h-8 w-8 place-items-center rounded-lg border border-line text-muted sm:hidden"
                  onClick={() => setSidebarOpen(true)}
                  aria-label="Open conversations"
                >
                  ☰
                </button>
                <h1 className="truncate font-display text-base font-bold sm:text-lg">
                  {activeId
                    ? conversations.find((c) => c.id === activeId)?.title ??
                      'Business Copilot'
                    : 'Business Copilot'}
                </h1>
              </div>
              {contextLine && (
                <p className="mt-0.5 hidden truncate text-[11px] text-muted md:block">
                  Context: {contextLine}
                </p>
              )}
            </div>
            <span className="shrink-0 rounded-full border border-line bg-panel px-2.5 py-1 text-[11px] text-muted">
              {mode === 'ai' ? 'Live AI' : 'Demo mode'}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
            {isWelcome ? (
              <div className="mx-auto flex max-w-xl flex-col items-center text-center animate-fade-up">
                <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-accent/30 bg-accent/10 text-accent">
                  <svg width="22" height="22" viewBox="0 0 16 16" fill="none" aria-hidden>
                    <path
                      d="M2.5 12.5 L8 3.5 L13.5 12.5"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle cx="8" cy="10.2" r="1.4" fill="currentColor" />
                  </svg>
                </div>
                <h2 className="font-display text-2xl font-bold tracking-tight">
                  How can I help {activeAnalysis.input.businessName}?
                </h2>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
                  Ask about cash, profits, risks, or growth — or manage notes and
                  records (“create a note…”, “show my notes”). Answers use your
                  latest check-in numbers and stay framed as business insights —
                  not financial advice.
                </p>
                <div className="mt-6 grid w-full gap-2 sm:grid-cols-2">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      disabled={busy}
                      onClick={() => void handleSend(s)}
                      className="rounded-xl border border-line bg-panel/80 px-3.5 py-3 text-left text-sm text-muted transition hover:border-accent/40 hover:text-text disabled:opacity-50"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-2xl space-y-4">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[92%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[85%] ${
                        m.role === 'user'
                          ? 'rounded-br-md bg-accent text-ink'
                          : 'rounded-bl-md border border-line bg-panel text-text'
                      }`}
                    >
                      {m.content}
                    </div>
                  </div>
                ))}
                {busy && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl rounded-bl-md border border-line bg-panel px-4 py-3 text-sm text-muted">
                      Thinking…
                    </div>
                  </div>
                )}
                <div ref={endRef} />
              </div>
            )}
          </div>

          <div className="border-t border-line bg-ink-2/80 px-4 py-3 sm:px-6">
            {!isWelcome && (
              <div className="mx-auto mb-2 flex max-w-2xl flex-wrap gap-2">
                {suggestions.slice(0, 3).map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={busy}
                    onClick={() => void handleSend(s)}
                    className="rounded-lg border border-line bg-panel/60 px-2.5 py-1 text-[11px] text-muted transition hover:border-accent/35 hover:text-text disabled:opacity-50"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
            <form
              onSubmit={onSubmit}
              className="mx-auto flex max-w-2xl gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about cash, notes, records…"
                disabled={busy}
                className="h-12 flex-1 rounded-xl border border-line bg-panel px-4 text-sm outline-none transition focus:border-accent/50 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                className="h-12 rounded-xl bg-accent px-5 text-sm font-semibold text-ink transition hover:bg-accent-dim disabled:opacity-50"
              >
                Send
              </button>
            </form>
            <p className="mx-auto mt-2 max-w-2xl text-center text-[11px] text-muted/80">
              Business insights only — not financial advice or guaranteed outcomes.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
