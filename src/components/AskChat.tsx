import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { BusinessAnalysis, ChatMessage } from '../types'
import { askSmeCompass } from '../lib/ai'

const SUGGESTIONS = [
  'Can I afford to expand?',
  'Where am I losing money?',
  'What should I prioritize this month?',
  'What happens if sales decrease?',
]

interface AskChatProps {
  analysis: BusinessAnalysis
}

export function AskChat({ analysis }: AskChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: `Hi — I'm SME Compass. Ask anything about ${analysis.input.businessName}'s cash, profits, risks, or growth. I'll keep answers simple and practical.`,
    },
  ])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState<'demo' | 'ai'>('demo')
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages, busy])

  async function send(question: string) {
    const trimmed = question.trim()
    if (!trimmed || busy) return

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
    }
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setBusy(true)

    try {
      const { reply, mode: replyMode } = await askSmeCompass(
        trimmed,
        analysis,
        [...messages, userMsg],
      )
      setMode(replyMode)
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: reply,
        },
      ])
    } finally {
      setBusy(false)
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault()
    void send(input)
  }

  return (
    <section className="rounded-2xl border border-line bg-panel/80 p-5 sm:p-6">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-lg font-bold">Ask SME Compass</h2>
          <p className="text-sm text-muted">
            AI-powered answers grounded in your calculated metrics.
          </p>
        </div>
        <span className="w-fit rounded-full border border-line bg-ink-2 px-2.5 py-1 text-[11px] text-muted">
          {mode === 'ai' ? 'Live AI mode' : 'Intelligent demo mode'}
        </span>
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            disabled={busy}
            onClick={() => void send(s)}
            className="rounded-lg border border-line bg-ink-2/70 px-3 py-1.5 text-left text-xs text-muted transition hover:border-accent/35 hover:text-text disabled:opacity-50"
          >
            {s}
          </button>
        ))}
      </div>

      <div className="mb-4 h-72 space-y-3 overflow-y-auto rounded-xl border border-line bg-ink-2/60 p-3 sm:h-80 sm:p-4">
        {messages.map((m) => (
          <div
            key={m.id}
            className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[90%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed sm:max-w-[80%] ${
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
            <div className="rounded-2xl rounded-bl-md border border-line bg-panel px-3.5 py-2.5 text-sm text-muted">
              Thinking…
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={onSubmit} className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about cash, expansion, risks…"
          disabled={busy}
          className="h-11 flex-1 rounded-xl border border-line bg-ink-2 px-3.5 text-sm outline-none transition focus:border-accent/50 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={busy || !input.trim()}
          className="h-11 rounded-xl bg-accent px-4 text-sm font-semibold text-ink transition hover:bg-accent-dim disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </section>
  )
}
