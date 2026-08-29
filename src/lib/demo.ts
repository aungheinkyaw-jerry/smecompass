import type { BusinessInput } from '../types'

/** Golden Bean Coffee — profitable but thin cash buffer + receivables drag */
export const DEMO_BUSINESS: BusinessInput = {
  businessName: 'Golden Bean Coffee',
  industry: 'Food & Beverage',
  employees: 8,
  monthlyRevenue: 4_500_000,
  monthlyExpenses: 3_600_000,
  cashAvailable: 1_200_000,
  outstandingPayments: 800_000,
  mainGoal: 'Expand the business',
}

export const INDUSTRIES = [
  'Food & Beverage',
  'Retail',
  'Services',
  'Manufacturing',
  'Agriculture',
  'Technology',
  'Healthcare',
  'Education',
  'Other',
] as const

export const BUSINESS_GOALS = [
  'Improve cash flow',
  'Increase profits',
  'Expand the business',
  'Reduce expenses',
  'Collect outstanding payments',
  'Hire more staff',
  'Stabilize operations',
] as const
