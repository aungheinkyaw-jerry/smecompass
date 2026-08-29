export type Industry =
  | 'Food & Beverage'
  | 'Retail'
  | 'Services'
  | 'Manufacturing'
  | 'Agriculture'
  | 'Technology'
  | 'Healthcare'
  | 'Education'
  | 'Other'

export type BusinessGoal =
  | 'Improve cash flow'
  | 'Increase profits'
  | 'Expand the business'
  | 'Reduce expenses'
  | 'Collect outstanding payments'
  | 'Hire more staff'
  | 'Stabilize operations'

export interface BusinessInput {
  businessName: string
  industry: Industry
  employees: number
  monthlyRevenue: number
  monthlyExpenses: number
  cashAvailable: number
  outstandingPayments: number
  mainGoal: BusinessGoal
}

export type HealthLevel = 'strong' | 'stable' | 'watch' | 'at-risk'

export interface FinancialMetrics {
  monthlyProfit: number
  profitMargin: number
  expenseRatio: number
  cashRunwayMonths: number
  cashRunwayDays: number
  receivablesRatio: number
  burnCoveredByReceivables: number
}

export interface InsightBlock {
  title: string
  summary: string
  detail: string
  severity?: HealthLevel
}

export interface RecommendedAction {
  priority: 1 | 2 | 3
  title: string
  why: string
  impact: string
}

export interface BusinessAnalysis {
  input: BusinessInput
  metrics: FinancialMetrics
  healthScore: number
  healthLevel: HealthLevel
  financialHealth: InsightBlock
  priorityRisk: InsightBlock
  growthOpportunity: InsightBlock
  actions: RecommendedAction[]
  financialReadiness: InsightBlock
  disclaimer: string
}

export type AppStep = 'landing' | 'form' | 'loading' | 'dashboard'

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
}
