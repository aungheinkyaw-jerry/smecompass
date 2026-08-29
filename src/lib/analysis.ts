import type {
  BusinessAnalysis,
  BusinessInput,
  FinancialMetrics,
  HealthLevel,
  InsightBlock,
  RecommendedAction,
} from '../types'
import { clamp } from './format'

export function calculateMetrics(input: BusinessInput): FinancialMetrics {
  const monthlyProfit = input.monthlyRevenue - input.monthlyExpenses
  const profitMargin =
    input.monthlyRevenue > 0 ? monthlyProfit / input.monthlyRevenue : 0
  const expenseRatio =
    input.monthlyRevenue > 0 ? input.monthlyExpenses / input.monthlyRevenue : 1
  const cashRunwayMonths =
    input.monthlyExpenses > 0
      ? input.cashAvailable / input.monthlyExpenses
      : input.cashAvailable > 0
        ? 12
        : 0
  const cashRunwayDays = cashRunwayMonths * 30
  const receivablesRatio =
    input.monthlyRevenue > 0
      ? input.outstandingPayments / input.monthlyRevenue
      : 0
  const burnCoveredByReceivables =
    input.monthlyExpenses > 0
      ? input.outstandingPayments / input.monthlyExpenses
      : 0

  return {
    monthlyProfit,
    profitMargin,
    expenseRatio,
    cashRunwayMonths,
    cashRunwayDays,
    receivablesRatio,
    burnCoveredByReceivables,
  }
}

function scoreProfitMargin(margin: number): number {
  if (margin <= 0) return clamp(40 + margin * 200, 0, 40)
  if (margin < 0.1) return 40 + (margin / 0.1) * 25
  if (margin < 0.2) return 65 + ((margin - 0.1) / 0.1) * 20
  return clamp(85 + ((margin - 0.2) / 0.2) * 15, 85, 100)
}

function scoreCashRunway(months: number): number {
  if (months < 0.25) return 15
  if (months < 0.5) return 30 + ((months - 0.25) / 0.25) * 15
  if (months < 1) return 45 + ((months - 0.5) / 0.5) * 20
  if (months < 2) return 65 + ((months - 1) / 1) * 20
  return clamp(85 + ((months - 2) / 2) * 15, 85, 100)
}

function scoreReceivables(ratio: number): number {
  if (ratio <= 0.05) return 95
  if (ratio <= 0.15) return 80
  if (ratio <= 0.25) return 60
  if (ratio <= 0.4) return 40
  return 20
}

function scoreExpenseRatio(ratio: number): number {
  if (ratio <= 0.7) return 95
  if (ratio <= 0.8) return 80
  if (ratio <= 0.9) return 60
  if (ratio <= 1) return 40
  return 20
}

export function calculateHealthScore(metrics: FinancialMetrics): number {
  const weighted =
    scoreProfitMargin(metrics.profitMargin) * 0.3 +
    scoreCashRunway(metrics.cashRunwayMonths) * 0.35 +
    scoreReceivables(metrics.receivablesRatio) * 0.2 +
    scoreExpenseRatio(metrics.expenseRatio) * 0.15

  return Math.round(clamp(weighted, 0, 100))
}

export function healthLevelFromScore(score: number): HealthLevel {
  if (score >= 80) return 'strong'
  if (score >= 65) return 'stable'
  if (score >= 45) return 'watch'
  return 'at-risk'
}

function buildFinancialHealth(
  metrics: FinancialMetrics,
  level: HealthLevel,
): InsightBlock {
  const profitLabel =
    metrics.monthlyProfit >= 0 ? 'profitable this month' : 'losing money this month'

  if (metrics.profitMargin >= 0.15 && metrics.cashRunwayMonths >= 1) {
    return {
      title: 'Financial Health',
      summary: `Your business is ${profitLabel} with a solid margin.`,
      detail: `Profit margin is ${(metrics.profitMargin * 100).toFixed(1)}% and cash covers about ${metrics.cashRunwayDays.toFixed(0)} days of expenses. Keep tracking both profit and cash together.`,
      severity: level,
    }
  }

  if (metrics.monthlyProfit > 0 && metrics.cashRunwayMonths < 0.75) {
    return {
      title: 'Financial Health',
      summary: 'Profitable on paper, but cash is tight.',
      detail: `You earn profit each month, yet available cash only covers about ${metrics.cashRunwayDays.toFixed(0)} days of expenses. Profit without cash buffer creates day-to-day pressure.`,
      severity: 'watch',
    }
  }

  if (metrics.monthlyProfit <= 0) {
    return {
      title: 'Financial Health',
      summary: 'Expenses are outpacing revenue.',
      detail: `Monthly expenses exceed revenue, so the business is not currently generating surplus. Focus first on cutting non-essential costs or lifting sales before growth spending.`,
      severity: 'at-risk',
    }
  }

  return {
    title: 'Financial Health',
    summary: `Your business is ${profitLabel}.`,
    detail: `Margin is ${(metrics.profitMargin * 100).toFixed(1)}% with an expense-to-revenue ratio of ${(metrics.expenseRatio * 100).toFixed(1)}%. Steady monitoring will help you stay ahead of surprises.`,
    severity: level,
  }
}

function buildPriorityRisk(
  input: BusinessInput,
  metrics: FinancialMetrics,
): InsightBlock {
  const thinCash = metrics.cashRunwayMonths < 0.75
  const highReceivables = metrics.receivablesRatio >= 0.15
  const negativeProfit = metrics.monthlyProfit < 0
  const highExpenses = metrics.expenseRatio > 0.9

  if (thinCash && highReceivables) {
    return {
      title: 'Priority Risk',
      summary: 'Cash buffer is thin while customer payments sit unpaid.',
      detail: `Cash covers only ~${metrics.cashRunwayDays.toFixed(0)} days of expenses, and outstanding payments equal ${(metrics.receivablesRatio * 100).toFixed(0)}% of monthly revenue. A slow week of collections could strain payroll and suppliers.`,
      severity: 'watch',
    }
  }

  if (thinCash) {
    return {
      title: 'Priority Risk',
      summary: 'Limited cash runway is the biggest near-term risk.',
      detail: `With about ${metrics.cashRunwayDays.toFixed(0)} days of expenses in cash, unexpected costs or a sales dip could create immediate pressure. Build a 30–60 day cash reserve as priority one.`,
      severity: 'watch',
    }
  }

  if (negativeProfit) {
    return {
      title: 'Priority Risk',
      summary: 'Operating at a monthly loss.',
      detail:
        'Spending more than you earn each month will drain cash over time. Identify the largest controllable costs and test a short plan to raise average daily sales.',
      severity: 'at-risk',
    }
  }

  if (highReceivables) {
    return {
      title: 'Priority Risk',
      summary: 'Too much money is tied up in unpaid invoices.',
      detail: `Outstanding customer payments are ${(metrics.receivablesRatio * 100).toFixed(0)}% of monthly revenue. Faster collections free cash without needing new sales.`,
      severity: 'watch',
    }
  }

  if (highExpenses) {
    return {
      title: 'Priority Risk',
      summary: 'Expense ratio leaves little room for error.',
      detail: `Expenses take ${(metrics.expenseRatio * 100).toFixed(0)}% of revenue. A small sales drop could wipe out profit. Review supplier terms and fixed costs.`,
      severity: 'watch',
    }
  }

  return {
    title: 'Priority Risk',
    summary: 'No urgent red flags — stay disciplined.',
    detail: `For ${input.businessName}, the main risk is complacency: keep reviewing cash weekly and avoid expanding faster than your cash buffer allows.`,
    severity: 'stable',
  }
}

function buildGrowthOpportunity(
  input: BusinessInput,
  metrics: FinancialMetrics,
): InsightBlock {
  const canCollect = metrics.receivablesRatio >= 0.1
  const profitable = metrics.monthlyProfit > 0
  const wantsExpand = input.mainGoal === 'Expand the business'

  if (profitable && canCollect && wantsExpand) {
    return {
      title: 'Growth Opportunity',
      summary: 'Collect receivables first, then fund expansion from freed cash.',
      detail: `You are profitable and aiming to expand. Unlocking outstanding payments (about ${Math.round(input.outstandingPayments).toLocaleString()} MMK) can strengthen cash before hiring, opening a new location, or increasing inventory.`,
      severity: 'stable',
    }
  }

  if (profitable && metrics.cashRunwayMonths >= 1.5) {
    return {
      title: 'Growth Opportunity',
      summary: 'Cash position supports measured growth experiments.',
      detail:
        'With healthier runway, you can test a small growth move — a marketing campaign, a new product line, or extended hours — while protecting core operations.',
      severity: 'strong',
    }
  }

  if (canCollect) {
    return {
      title: 'Growth Opportunity',
      summary: 'Faster collections are your quickest growth lever.',
      detail:
        'Improving payment follow-up can raise available cash within weeks. That cash can then support inventory, promotions, or staffing aligned with your goal.',
      severity: 'stable',
    }
  }

  if (metrics.expenseRatio > 0.85) {
    return {
      title: 'Growth Opportunity',
      summary: 'Margin improvement unlocks more growth capacity.',
      detail:
        'Trimming 5–10% of controllable expenses or raising prices carefully on popular items can free profit for reinvestment without heavy new spending.',
      severity: 'watch',
    }
  }

  return {
    title: 'Growth Opportunity',
    summary: 'Steady operations create room to improve customer value.',
    detail: `Focus on repeat customers and average order value in ${input.industry}. Small, consistent gains often outperform risky leaps.`,
    severity: 'stable',
  }
}

function buildActions(
  input: BusinessInput,
  metrics: FinancialMetrics,
): RecommendedAction[] {
  const actions: RecommendedAction[] = []

  if (metrics.cashRunwayMonths < 1) {
    actions.push({
      priority: 1,
      title: 'Protect and rebuild your cash buffer',
      why: `Cash currently covers only about ${metrics.cashRunwayDays.toFixed(0)} days of expenses.`,
      impact: 'Reduces the chance of missed payroll or supplier delays.',
    })
  }

  if (metrics.receivablesRatio >= 0.1) {
    actions.push({
      priority: (actions.length + 1) as 1 | 2 | 3,
      title: 'Follow up on outstanding customer payments this week',
      why: `${Math.round(input.outstandingPayments).toLocaleString()} MMK is still unpaid.`,
      impact: 'Converts sales already made into usable cash quickly.',
    })
  }

  if (metrics.expenseRatio > 0.85 || input.mainGoal === 'Reduce expenses') {
    actions.push({
      priority: (actions.length + 1) as 1 | 2 | 3,
      title: 'Review your top three monthly expenses',
      why: `Expenses are ${(metrics.expenseRatio * 100).toFixed(0)}% of revenue.`,
      impact: 'Even a small cut improves margin and cash every month.',
    })
  }

  if (
    input.mainGoal === 'Expand the business' &&
    metrics.monthlyProfit > 0 &&
    actions.length < 3
  ) {
    actions.push({
      priority: (actions.length + 1) as 1 | 2 | 3,
      title: 'Define a cash-safe expansion checkpoint',
      why: 'Expansion is healthier once cash covers at least 30–45 days of expenses.',
      impact: 'Lets you grow without putting daily operations at risk.',
    })
  }

  if (actions.length < 3 && metrics.monthlyProfit > 0) {
    actions.push({
      priority: (actions.length + 1) as 1 | 2 | 3,
      title: 'Set a simple weekly money check-in',
      why: 'Regular visibility prevents surprises for busy SME owners.',
      impact: 'Helps you spot cash or sales changes early enough to act.',
    })
  }

  if (actions.length < 3) {
    actions.push({
      priority: (actions.length + 1) as 1 | 2 | 3,
      title: 'Map one practical step toward your main goal',
      why: `Your stated goal is: ${input.mainGoal}.`,
      impact: 'Keeps decisions focused instead of scattered.',
    })
  }

  return actions.slice(0, 3).map((a, i) => ({
    ...a,
    priority: (i + 1) as 1 | 2 | 3,
  }))
}

function buildFinancialReadiness(
  input: BusinessInput,
  metrics: FinancialMetrics,
  score: number,
): InsightBlock {
  const readyToExpand =
    metrics.monthlyProfit > 0 &&
    metrics.cashRunwayMonths >= 1 &&
    metrics.receivablesRatio < 0.2

  if (readyToExpand && input.mainGoal === 'Expand the business') {
    return {
      title: 'Financial Readiness Insight',
      summary: 'Fundamentals support careful expansion planning.',
      detail:
        'Profitability and cash look workable for planning growth. Still treat this as a planning signal — not bank approval or credit advice. Confirm supplier terms and a buffer before committing.',
      severity: 'strong',
    }
  }

  if (metrics.monthlyProfit > 0 && metrics.cashRunwayMonths < 1) {
    return {
      title: 'Financial Readiness Insight',
      summary: 'Not ready for major expansion until cash improves.',
      detail:
        'The business can generate profit, but cash runway is too short for large new commitments. Prioritize collections and a cash reserve before opening a new outlet, hiring heavily, or taking on fixed costs.',
      severity: 'watch',
    }
  }

  if (metrics.monthlyProfit <= 0) {
    return {
      title: 'Financial Readiness Insight',
      summary: 'Stabilize profitability before growth spending.',
      detail:
        'Financial readiness for growth is low while the business is not covering monthly costs. Focus on break-even first; then revisit expansion with clearer numbers.',
      severity: 'at-risk',
    }
  }

  return {
    title: 'Financial Readiness Insight',
    summary: `Overall readiness score sits at ${score}/100 for planning decisions.`,
    detail:
      'Use this as a practical compass for priorities — not as a credit score, loan decision, or official banking advice. Re-check after any big change in sales, costs, or cash.',
    severity: healthLevelFromScore(score),
  }
}

export function analyzeBusiness(input: BusinessInput): BusinessAnalysis {
  const metrics = calculateMetrics(input)
  const healthScore = calculateHealthScore(metrics)
  const healthLevel = healthLevelFromScore(healthScore)

  return {
    input,
    metrics,
    healthScore,
    healthLevel,
    financialHealth: buildFinancialHealth(metrics, healthLevel),
    priorityRisk: buildPriorityRisk(input, metrics),
    growthOpportunity: buildGrowthOpportunity(input, metrics),
    actions: buildActions(input, metrics),
    financialReadiness: buildFinancialReadiness(input, metrics, healthScore),
    disclaimer:
      'SME Compass provides educational business insights only. This is not official banking advice, credit approval, a credit score, or a lending decision.',
  }
}
