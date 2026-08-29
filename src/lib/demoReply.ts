import type { BusinessAnalysis } from '../types'
import { formatDays, formatMMK, formatPercent } from './format'

function hasAny(text: string, words: string[]): boolean {
  return words.some((w) => text.includes(w))
}

const SAFETY =
  'These are business insights and considerations based on your snapshot — not financial advice, guaranteed outcomes, or a banking decision.'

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
    '',
    SAFETY,
  ].join('\n')
}

/** Intelligent demo replies grounded only in provided analysis numbers */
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
        `Based on your snapshot, ${input.businessName} may be ready to carefully plan expansion — not rush it.`,
        `You are currently profitable (${formatMMK(metrics.monthlyProfit)}/month) and cash covers about ${formatDays(metrics.cashRunwayDays)}.`,
        'Before committing, consider: keep at least 30–45 days of expenses in cash, confirm demand, and start with a small test rather than a large fixed cost.',
        '',
        SAFETY,
      ].join('\n')
    }

    return [
      `Right now, major expansion looks early for ${input.businessName}.`,
      `Cash covers only about ${formatDays(metrics.cashRunwayDays)}, while outstanding payments are ${formatMMK(input.outstandingPayments)}.`,
      'You can still prepare: collect unpaid invoices, protect a cash buffer, and set a checkpoint (for example, 30+ days of expenses in cash) before adding rent, staff, or inventory.',
      `Your goal ("${input.mainGoal}") can stay on the roadmap — sequence cash strength first, then growth.`,
      '',
      SAFETY,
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
        : '• Receivables look relatively manageable based on this snapshot.',
      '',
      'Practical check this week: list your top 3 expenses and one collection follow-up. Cutting a small recurring cost or collecting one overdue invoice often helps faster than guessing.',
      '',
      SAFETY,
    ].join('\n')
  }

  if (hasAny(q, ['priorit', 'this month', 'should i', 'focus', 'first', 'do next'])) {
    return [
      `For ${input.businessName} this month, consider prioritizing in this order:`,
      ...actions.map((a) => `${a.priority}. ${a.title} — ${a.why}`),
      '',
      `Biggest risk to watch: ${priorityRisk.summary}`,
      `Best opportunity: ${growthOpportunity.summary}`,
      '',
      SAFETY,
    ].join('\n')
  }

  if (
    hasAny(q, [
      'sales decrease',
      'sales drop',
      'revenue drop',
      'if sales',
      'slow month',
      'what happens',
      'decrease by 20',
      '20%',
    ])
  ) {
    const drop20Revenue = input.monthlyRevenue * 0.8
    const drop20Profit = drop20Revenue - input.monthlyExpenses
    return [
      `If sales decrease by 20% for ${input.businessName} (holding expenses at ${formatMMK(input.monthlyExpenses)}):`,
      `• Revenue would be about ${formatMMK(drop20Revenue)} (from ${formatMMK(input.monthlyRevenue)}).`,
      `• Monthly profit would change to about ${formatMMK(drop20Profit)}.`,
      `• Current cash still covers roughly ${formatDays(metrics.cashRunwayDays)} of expenses — so a weaker sales month plus a thin cash buffer can feel stressful quickly.`,
      '',
      'Considerations: collect receivables early, pause non-essential spending, and protect a minimum cash floor before sales soften.',
      '',
      SAFETY,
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
        ? 'Cash appears to be the main near-term constraint. Consider aiming for at least 30 days of expenses in reserve.'
        : 'Cash looks more comfortable on this snapshot — keep a weekly check so growth spending does not erode the buffer.',
      '',
      SAFETY,
    ].join('\n')
  }

  if (hasAny(q, ['profit', 'margin', 'health', 'score', 'how am i'])) {
    return [
      `${input.businessName} health score: ${healthScore}/100 (${analysis.healthLevel}).`,
      `Monthly profit: ${formatMMK(metrics.monthlyProfit)} · Margin: ${formatPercent(metrics.profitMargin)} · Expense ratio: ${formatPercent(metrics.expenseRatio)}.`,
      analysis.financialHealth.detail,
      '',
      SAFETY,
    ].join('\n')
  }

  if (hasAny(q, ['risk'])) {
    return `${priorityRisk.summary}\n\n${priorityRisk.detail}\n\n${SAFETY}`
  }

  if (hasAny(q, ['opportunit', 'growth'])) {
    return `${growthOpportunity.summary}\n\n${growthOpportunity.detail}\n\n${SAFETY}`
  }

  return buildContextReply(analysis)
}
