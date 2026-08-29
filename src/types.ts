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

/** App navigation / flow steps */
export type AppStep = 'landing' | 'form' | 'loading' | 'dashboard' | 'copilot'

export interface User {
  id: string
  name: string
  email: string
  isDemo: boolean
}

export interface BusinessProfile {
  id: string
  userId: string
  input: BusinessInput
  updatedAt: string
}

export interface StoredAnalysis {
  id: string
  userId: string
  businessProfileId: string
  analysis: BusinessAnalysis
  createdAt: string
}

export interface Conversation {
  id: string
  userId: string
  businessProfileId: string | null
  analysisId: string | null
  title: string
  createdAt: string
  updatedAt: string
}

export interface Message {
  id: string
  conversationId: string
  userId: string
  role: 'user' | 'assistant'
  content: string
  createdAt: string
}

/** Chat-managed business records (notes, actions, goals, etc.) */
export type BusinessRecordType =
  | 'note'
  | 'action'
  | 'goal'
  | 'expense'
  | 'revenue'
  | 'other'

export type BusinessRecordStatus = 'open' | 'done' | 'archived'

export interface BusinessRecord {
  id: string
  userId: string
  businessProfileId: string | null
  type: BusinessRecordType
  title: string
  details: string
  amount: number | null
  status: BusinessRecordStatus
  createdAt: string
  updatedAt: string
}

export interface PendingCrudAction {
  id: string
  userId: string
  conversationId: string
  operation: 'delete' | 'update'
  target: 'record' | 'profile'
  recordId: string
  preview: string
  /** For confirmed updates */
  updatePatch?: Partial<Pick<BusinessRecord, 'title' | 'details' | 'status' | 'amount' | 'type'>>
  profilePatch?: Partial<BusinessInput>
  createdAt: string
}

/** @deprecated Prefer Message — kept for transitional typing */
export type ChatMessage = Pick<Message, 'id' | 'role' | 'content'>
