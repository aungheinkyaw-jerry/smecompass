import type { Connect, Plugin } from 'vite'
import type { IncomingMessage } from 'node:http'

async function readBody(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = []
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

/**
 * Dev/preview middleware: OpenAI key stays server-side (OPENAI_API_KEY).
 * Returns 503 when unset so the client falls back to intelligent demo mode.
 */
export function chatApiPlugin(): Plugin {
  const handler: Connect.NextHandleFunction = async (req, res, next) => {
    if (!req.url?.startsWith('/api/chat') || req.method !== 'POST') {
      next()
      return
    }

    try {
      const raw = await readBody(req)
      const body = JSON.parse(raw) as {
        question?: string
        context?: Record<string, unknown>
        history?: { role: string; content: string }[]
      }

      const apiKey = process.env.OPENAI_API_KEY
      if (!apiKey) {
        res.statusCode = 503
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ mode: 'demo', error: 'AI API not configured' }))
        return
      }

      const system = [
        'You are SME Compass Business Copilot — a supportive AI assistant for SME owners in Myanmar.',
        'Explain simply. Be practical and encouraging. Use MMK amounts from the provided context only.',
        'Do NOT claim to be a financial advisor. Do NOT guarantee financial outcomes.',
        'Frame suggestions as business insights and considerations.',
        'Never invent exact financial figures that are not in the context.',
        'Never present yourself as a bank, lender, or credit bureau.',
        `Business context JSON: ${JSON.stringify(body.context ?? {})}`,
      ].join('\n')

      const messages = [
        { role: 'system', content: system },
        ...(body.history ?? []).map((m) => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content,
        })),
        { role: 'user', content: body.question ?? '' },
      ]

      const upstream = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.4,
          messages,
        }),
      })

      if (!upstream.ok) {
        res.statusCode = 502
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ mode: 'demo', error: 'Upstream AI error' }))
        return
      }

      const data = (await upstream.json()) as {
        choices?: { message?: { content?: string } }[]
      }
      const reply = data.choices?.[0]?.message?.content?.trim() ?? ''

      res.statusCode = 200
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify({ reply, mode: 'ai' }))
    } catch (err) {
      res.statusCode = 500
      res.setHeader('Content-Type', 'application/json')
      res.end(
        JSON.stringify({
          mode: 'demo',
          error: err instanceof Error ? err.message : 'Chat error',
        }),
      )
    }
  }

  return {
    name: 'sme-compass-chat-api',
    configureServer(server) {
      server.middlewares.use(handler)
    },
    configurePreviewServer(server) {
      server.middlewares.use(handler)
    },
  }
}
