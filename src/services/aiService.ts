import type { BusinessAnalysis, Message } from '../types'
import { formatDays, formatMMK, formatPercent } from '../lib/format'
import { generateDemoReply } from '../lib/demoReply'
import { saveMessage } from './conversationStore'
import { getCrudHelpHints, handleCrudMessage } from './crudService'

export type AiMode = 'demo' | 'ai'

export interface BusinessContextPayload {
  businessName: string
  industry: string
  employees: number
  mainGoal: string
  monthlyRevenue: number
  monthlyExpenses: number
  cashAvailable: number
  outstandingPayments: number
  monthlyProfit: number
  profitMargin: number
  expenseRatio: number
  cashRunwayDays: number
  receivablesRatio: number
  healthScore: number
  healthLevel: string
  priorityRisk: string
  growthOpportunity: string
  actions: { priority: number; title: string; why: string }[]
  disclaimer: string
}

export function buildBusinessContext(
  analysis: BusinessAnalysis,
): BusinessContextPayload {
  return {
    businessName: analysis.input.businessName,
    industry: analysis.input.industry,
    employees: analysis.input.employees,
    mainGoal: analysis.input.mainGoal,
    monthlyRevenue: analysis.input.monthlyRevenue,
    monthlyExpenses: analysis.input.monthlyExpenses,
    cashAvailable: analysis.input.cashAvailable,
    outstandingPayments: analysis.input.outstandingPayments,
    monthlyProfit: analysis.metrics.monthlyProfit,
    profitMargin: analysis.metrics.profitMargin,
    expenseRatio: analysis.metrics.expenseRatio,
    cashRunwayDays: analysis.metrics.cashRunwayDays,
    receivablesRatio: analysis.metrics.receivablesRatio,
    healthScore: analysis.healthScore,
    healthLevel: analysis.healthLevel,
    priorityRisk: analysis.priorityRisk.summary,
    growthOpportunity: analysis.growthOpportunity.summary,
    actions: analysis.actions.map((a) => ({
      priority: a.priority,
      title: a.title,
      why: a.why,
    })),
    disclaimer: analysis.disclaimer,
  }
}

export function formatContextSummary(ctx: BusinessContextPayload): string {
  return [
    `${ctx.businessName} (${ctx.industry})`,
    `Revenue ${formatMMK(ctx.monthlyRevenue)} · Expenses ${formatMMK(ctx.monthlyExpenses)}`,
    `Cash ${formatMMK(ctx.cashAvailable)} · Receivables ${formatMMK(ctx.outstandingPayments)}`,
    `Profit ${formatMMK(ctx.monthlyProfit)} (${formatPercent(ctx.profitMargin)}) · Runway ~${formatDays(ctx.cashRunwayDays)}`,
    `Health ${ctx.healthScore}/100 (${ctx.healthLevel})`,
  ].join(' · ')
}

export function getSuggestedQuestions(_analysis?: BusinessAnalysis | null): string[] {
  return [
    'Can I afford to expand?',
    'Where am I losing money?',
    'What should I prioritize this month?',
    'What happens if sales decrease by 20%?',
    ...getCrudHelpHints().slice(0, 2),
  ]
}

async function receiveAiResponse(
  question: string,
  analysis: BusinessAnalysis,
  history: Pick<Message, 'role' | 'content'>[],
): Promise<{ reply: string; mode: AiMode }> {
  const context = buildBusinessContext(analysis)

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question,
        context,
        history: history.slice(-8),
      }),
    })

    if (res.status === 503) {
      await new Promise((r) => setTimeout(r, 400))
      return { reply: generateDemoReply(question, analysis), mode: 'demo' }
    }

    if (!res.ok) {
      return { reply: generateDemoReply(question, analysis), mode: 'demo' }
    }

    const data = (await res.json()) as { reply?: string; mode?: AiMode }
    if (!data.reply?.trim()) {
      return { reply: generateDemoReply(question, analysis), mode: 'demo' }
    }
    return { reply: data.reply.trim(), mode: data.mode === 'ai' ? 'ai' : 'demo' }
  } catch {
    await new Promise((r) => setTimeout(r, 400))
    return { reply: generateDemoReply(question, analysis), mode: 'demo' }
  }
}

/**
 * Send a user message, persist it, get an AI/demo reply, persist the reply.
 * Conversations are user-scoped via conversationStore.
 * CRUD intents are handled before falling back to advisory chat.
 */
export async function sendMessage(options: {
  conversationId: string
  question: string
  analysis: BusinessAnalysis
  priorMessages: Message[]
}): Promise<{
  userMessage: Message
  assistantMessage: Message
  mode: AiMode
  refreshedAnalysis?: BusinessAnalysis
}> {
  const question = options.question.trim()
  if (!question) throw new Error('Message cannot be empty')

  const userMessage = saveMessage({
    conversationId: options.conversationId,
    role: 'user',
    content: question,
  })

  const crud = handleCrudMessage({
    conversationId: options.conversationId,
    message: question,
    analysis: options.analysis,
  })

  let reply: string
  let mode: AiMode = 'demo'
  let refreshedAnalysis: BusinessAnalysis | undefined

  if (crud.handled) {
    await new Promise((r) => setTimeout(r, 250))
    reply = crud.reply
    refreshedAnalysis = crud.refreshedAnalysis
  } else {
    const ai = await receiveAiResponse(
      question,
      options.analysis,
      [...options.priorMessages, userMessage],
    )
    reply = ai.reply
    mode = ai.mode
  }

  const assistantMessage = saveMessage({
    conversationId: options.conversationId,
    role: 'assistant',
    content: reply,
  })

  return { userMessage, assistantMessage, mode, refreshedAnalysis }
}

export { generateDemoReply }
