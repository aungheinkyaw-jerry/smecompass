import type { BusinessAnalysis, ChatMessage } from '../types'
import { formatDays, formatMMK, formatPercent } from './format'

function hasAny(text: string, words: string[]): boolean {
  return words.some((w) => text.includes(w))
}

function buildContextReply(analysis: BusinessAnalysis): string {
  const { input, metrics, healthScore, priorityRisk, growthOpportunity, actions } =
    analysis

  return [
    `Here's a quick read on ${input.businessName}:`,
    `• Health score: ${healthScore}/100 (${analysis.healthLevel})`,
    `• Monthly profit: ${formatMMK(metrics.monthlyProfit)} (${formatPercent(metrics.profitMargin)} margin)`,
    `• Cash runway: ~${formatDays(metrics.cashRunwayDays)}`,
    `• Priority risk: ${priorityRisk.summary}`,
    `• Growth angle: ${growthOpportunity.summary}`,
    `• Top action: ${actions[0]?.title ?? 'Review your numbers weekly'}`,
    '',
    'Ask me about expansion, cash, expenses, or what to prioritize this month.',
  ].join('\n')
}

export function generateDemoReply(
  question: string,
  analysis: BusinessAnalysis,
): string {
  const q = question.toLowerCase().trim()
  const { input, metrics, actions, priorityRisk, growthOpportunity, healthScore } =
    analysis

  if (!q) {
    return 'Ask a question about your cash, profits, risks, or growth plans.'
  }

  if (hasAny(q, ['expand', 'expansion', 'grow', 'open', 'hire', 'afford'])) {
    const ready =
      metrics.monthlyProfit > 0 &&
      metrics.cashRunwayMonths >= 1 &&
      metrics.receivablesRatio < 0.2

    if (ready) {
      return [
        `Based on your snapshot, ${input.businessName} looks carefully ready to plan expansion — not rush it.`,
        `You are profitable (${formatMMK(metrics.monthlyProfit)}/month) and cash covers about ${formatDays(metrics.cashRunwayDays)}.`,
        'Before committing: keep at least 30–45 days of expenses in cash, confirm demand, and start with a small test (extra shift, limited menu, or modest marketing) rather than a large fixed cost.',
        '',
        'This is planning guidance only — not a loan or credit approval.',
      ].join('\n')
    }

    return [
      `Right now, expansion looks early for ${input.businessName}.`,
      `Cash covers only about ${formatDays(metrics.cashRunwayDays)}, while outstanding payments are ${formatMMK(input.outstandingPayments)}.`,
      'You can still prepare: collect unpaid invoices, protect a cash buffer, and set a checkpoint (for example, 30+ days of expenses in cash) before adding rent, staff, or inventory.',
      `Your goal ("${input.mainGoal}") is achievable — sequence cash strength first, then growth.`,
      '',
      'This is planning guidance only — not banking or credit advice.',
    ].join('\n')
  }

  if (hasAny(q, ['losing', 'loss', 'waste', 'expense', 'cost', 'leak'])) {
    const expensePressure = metrics.expenseRatio >= 0.8
    return [
      `Where money pressure shows up for ${input.businessName}:`,
      `• Expenses take ${formatPercent(metrics.expenseRatio)} of revenue${expensePressure ? ' — that leaves a thin cushion' : ''}.`,
      `• Monthly profit is ${formatMMK(metrics.monthlyProfit)} (${formatPercent(metrics.profitMargin)} margin).`,
      metrics.receivablesRatio >= 0.1
        ? `• ${formatMMK(input.outstandingPayments)} in unpaid customer payments is cash you earned but cannot use yet.`
        : '• Receivables look relatively manageable.',
      '',
      'Practical check this week: list your top 3 expenses and one collection follow-up. Cutting a small recurring cost or collecting one overdue invoice often helps faster than guessing.',
    ].join('\n')
  }

  if (hasAny(q, ['priorit', 'this month', 'should i', 'focus', 'first', 'do next'])) {
    return [
      `For ${input.businessName} this month, prioritize in this order:`,
      ...actions.map(
        (a) => `${a.priority}. ${a.title} — ${a.why}`,
      ),
      '',
      `Biggest risk to watch: ${priorityRisk.summary}`,
      `Best opportunity: ${growthOpportunity.summary}`,
    ].join('\n')
  }

  if (hasAny(q, ['sales decrease', 'sales drop', 'revenue drop', 'if sales', 'slow month', 'what happens'])) {
    const drop10Profit = metrics.monthlyProfit - input.monthlyRevenue * 0.1
    const drop20Profit = metrics.monthlyProfit - input.monthlyRevenue * 0.2
    return [
      `If sales soften for ${input.businessName} (holding expenses steady):`,
      `• A 10% sales drop would change monthly profit to about ${formatMMK(drop10Profit)}.`,
      `• A 20% sales drop would change monthly profit to about ${formatMMK(drop20Profit)}.`,
      `• Current cash would still cover roughly ${formatDays(metrics.cashRunwayDays)} of expenses — so a weak month plus thin cash can feel stressful quickly.`,
      '',
      'Buffering moves: collect receivables early, pause non-essential spending, and protect a minimum cash floor before sales dip.',
    ].join('\n')
  }

  if (hasAny(q, ['cash', 'runway', 'liquidity', 'payroll'])) {
    return [
      `Cash snapshot for ${input.businessName}:`,
      `• Available cash: ${formatMMK(input.cashAvailable)}`,
      `• Monthly expenses: ${formatMMK(input.monthlyExpenses)}`,
      `• Approximate runway: ${formatDays(metrics.cashRunwayDays)}`,
      `• Outstanding payments that could strengthen cash: ${formatMMK(input.outstandingPayments)}`,
      '',
      metrics.cashRunwayMonths < 1
        ? 'Cash is the constraint to manage first. Aim for at least 30 days of expenses in reserve.'
        : 'Cash looks more comfortable — keep a weekly check so growth spending does not erode the buffer.',
    ].join('\n')
  }

  if (hasAny(q, ['profit', 'margin', 'health', 'score', 'how am i'])) {
    return [
      `${input.businessName} health score: ${healthScore}/100 (${analysis.healthLevel}).`,
      `Monthly profit: ${formatMMK(metrics.monthlyProfit)} · Margin: ${formatPercent(metrics.profitMargin)} · Expense ratio: ${formatPercent(metrics.expenseRatio)}.`,
      analysis.financialHealth.detail,
      '',
      analysis.disclaimer,
    ].join('\n')
  }

  if (hasAny(q, ['risk'])) {
    return `${priorityRisk.summary}\n\n${priorityRisk.detail}\n\n${analysis.disclaimer}`
  }

  if (hasAny(q, ['opportunit', 'growth'])) {
    return `${growthOpportunity.summary}\n\n${growthOpportunity.detail}\n\n${analysis.disclaimer}`
  }

  return buildContextReply(analysis)
}

export async function askSmeCompass(
  question: string,
  analysis: BusinessAnalysis,
  history: ChatMessage[],
): Promise<{ reply: string; mode: 'demo' | 'ai' }> {
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY as string | undefined

  if (!apiKey) {
    await new Promise((r) => setTimeout(r, 450))
    return { reply: generateDemoReply(question, analysis), mode: 'demo' }
  }

  try {
    const system = [
      'You are SME Compass, a supportive AI business co-pilot for SME owners in Myanmar.',
      'Explain simply. Be practical and encouraging. Use MMK amounts.',
      'Never present yourself as a bank, lender, or credit bureau.',
      'Never claim to approve loans or provide official credit scores.',
      'Use only the provided metrics; do not invent financial figures.',
      `Business: ${JSON.stringify({
        name: analysis.input.businessName,
        industry: analysis.input.industry,
        goal: analysis.input.mainGoal,
        metrics: analysis.metrics,
        healthScore: analysis.healthScore,
        risk: analysis.priorityRisk.summary,
        opportunity: analysis.growthOpportunity.summary,
        actions: analysis.actions,
      })}`,
    ].join('\n')

    const messages = [
      { role: 'system', content: system },
      ...history.slice(-6).map((m) => ({
        role: m.role,
        content: m.content,
      })),
      { role: 'user', content: question },
    ]

    const res = await fetch('https://api.openai.com/v1/chat/completions', {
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

    if (!res.ok) {
      return { reply: generateDemoReply(question, analysis), mode: 'demo' }
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[]
    }
    const reply = data.choices?.[0]?.message?.content?.trim()
    if (!reply) {
      return { reply: generateDemoReply(question, analysis), mode: 'demo' }
    }
    return { reply, mode: 'ai' }
  } catch {
    return { reply: generateDemoReply(question, analysis), mode: 'demo' }
  }
}
