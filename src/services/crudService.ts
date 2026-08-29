import type {
  BusinessAnalysis,
  BusinessInput,
  BusinessRecord,
  BusinessRecordStatus,
  BusinessRecordType,
  PendingCrudAction,
} from '../types'
import { analyzeBusiness } from '../lib/analysis'
import { formatMMK } from '../lib/format'
import { getCurrentUser } from './session'
import {
  getLatestBusinessProfile,
  listBusinessProfiles,
  persistBusinessSnapshot,
  updateBusinessProfile,
} from './businessStore'
import {
  clearPendingCrud,
  getPendingCrud,
  setPendingCrud,
} from './pendingCrudStore'
import {
  createBusinessRecord,
  deleteBusinessRecord,
  findBusinessRecords,
  getBusinessRecord,
  listBusinessRecords,
  updateBusinessRecord,
} from './recordStore'

export interface CrudResult {
  handled: boolean
  reply: string
  refreshedAnalysis?: BusinessAnalysis
}

const CONFIRM_YES =
  /^(yes|y|confirm|confirmed|ok|okay|do it|proceed|delete it|go ahead)\b/i
const CONFIRM_NO =
  /^(no|n|cancel|cancelled|canceled|stop|nevermind|never mind|don't|dont)\b/i

function parseAmount(text: string): number | null {
  const cleaned = text.replace(/,/g, '')
  const match = cleaned.match(/(\d+(?:\.\d+)?)\s*(mmk|k|m)?/i)
  if (!match) return null
  let value = Number(match[1])
  if (!Number.isFinite(value)) return null
  const unit = (match[2] ?? '').toLowerCase()
  if (unit === 'k') value *= 1_000
  if (unit === 'm') value *= 1_000_000
  return Math.round(value)
}

function detectRecordType(text: string): BusinessRecordType {
  const t = text.toLowerCase()
  if (/\b(action|task|todo|to-do)\b/.test(t)) return 'action'
  if (/\bgoal\b/.test(t)) return 'goal'
  if (/\b(expense|cost|spend)\b/.test(t)) return 'expense'
  if (/\b(revenue|income|sale)\b/.test(t)) return 'revenue'
  if (/\b(note|reminder|memo)\b/.test(t)) return 'note'
  return 'note'
}

function formatRecord(r: BusinessRecord): string {
  const bits = [
    `• [${r.type}] ${r.title}`,
    `  id: ${r.id}`,
    `  status: ${r.status}`,
  ]
  if (r.details) bits.push(`  details: ${r.details}`)
  if (r.amount != null) bits.push(`  amount: ${formatMMK(r.amount)}`)
  bits.push(`  updated: ${new Date(r.updatedAt).toLocaleString()}`)
  return bits.join('\n')
}

function resolveRecordQuery(
  query: string,
  typeHint?: BusinessRecordType,
): { record?: BusinessRecord; error?: string } {
  const q = query.trim()
  if (!q) {
    return { error: 'Please specify which record (title or id).' }
  }

  const byId = (() => {
    try {
      return getBusinessRecord(q)
    } catch {
      return null
    }
  })()
  if (byId) return { record: byId }

  const matches = findBusinessRecords(q, getCurrentUser().id, typeHint)
  if (matches.length === 1) return { record: matches[0] }
  if (matches.length === 0) {
    return { error: `I couldn't find a record matching "${q}" in your data.` }
  }
  return {
    error: [
      `I found ${matches.length} matching records. Please be more specific (use the id):`,
      ...matches.slice(0, 5).map((r) => `• ${r.title} (${r.id})`),
    ].join('\n'),
  }
}

function executePending(pending: PendingCrudAction): CrudResult {
  if (pending.target === 'record' && pending.operation === 'delete') {
    const deleted = deleteBusinessRecord(pending.recordId)
    return {
      handled: true,
      reply: `Deleted successfully.\n\nRemoved ${deleted.type}: "${deleted.title}" (${deleted.id}).`,
    }
  }

  if (
    pending.target === 'record' &&
    pending.operation === 'update' &&
    pending.updatePatch
  ) {
    const updated = updateBusinessRecord(pending.recordId, pending.updatePatch)
    return {
      handled: true,
      reply: `Updated successfully.\n\n${formatRecord(updated)}`,
    }
  }

  if (
    pending.target === 'profile' &&
    pending.operation === 'update' &&
    pending.profilePatch
  ) {
    const profile = getLatestBusinessProfile()
    if (!profile || profile.id !== pending.recordId) {
      throw new Error('Business profile not found or no longer current.')
    }
    const updated = updateBusinessProfile(profile.id, pending.profilePatch)
    const analysis = analyzeBusiness(updated.input)
    persistBusinessSnapshot(analysis)
    return {
      handled: true,
      reply: [
        'Business profile updated successfully.',
        `• Name: ${updated.input.businessName}`,
        `• Revenue: ${formatMMK(updated.input.monthlyRevenue)}`,
        `• Expenses: ${formatMMK(updated.input.monthlyExpenses)}`,
        `• Cash: ${formatMMK(updated.input.cashAvailable)}`,
        `• Outstanding: ${formatMMK(updated.input.outstandingPayments)}`,
        '',
        'Insights context has been refreshed from these numbers.',
      ].join('\n'),
      refreshedAnalysis: analysis,
    }
  }

  throw new Error('Unsupported pending action.')
}

function handlePendingConfirmation(
  conversationId: string,
  message: string,
): CrudResult | null {
  const pending = getPendingCrud(conversationId)
  if (!pending) return null

  if (CONFIRM_NO.test(message.trim())) {
    clearPendingCrud(conversationId)
    return {
      handled: true,
      reply: 'Cancelled. No changes were made to your records.',
    }
  }

  if (!CONFIRM_YES.test(message.trim())) {
    return {
      handled: true,
      reply: [
        'I still have a pending change waiting for your confirmation:',
        pending.preview,
        '',
        'Reply **yes** to confirm, or **no** to cancel.',
      ].join('\n'),
    }
  }

  try {
    const result = executePending(pending)
    clearPendingCrud(conversationId)
    return result
  } catch (err) {
    clearPendingCrud(conversationId)
    return {
      handled: true,
      reply: `Error: ${err instanceof Error ? err.message : 'Could not complete the change.'}`,
    }
  }
}

function tryCreate(message: string, analysis: BusinessAnalysis): CrudResult | null {
  const createRe =
    /^(?:please\s+)?(?:create|add|save|make)\s+(?:a\s+|an\s+)?(note|action|task|goal|expense|revenue|record|reminder)(?:\s+record)?\s*(?:[:\-–]|called|titled|named|for|about)?\s*(.+)$/i
  const m = message.trim().match(createRe)
  if (!m) return null

  const type = detectRecordType(m[1] ?? 'note')
  let rest = (m[2] ?? '').trim()
  if (!rest) {
    return {
      handled: true,
      reply:
        'To create a record, include a title. Example:\nCreate a note: Follow up on outstanding payments this week',
    }
  }

  let amount: number | null = null
  const amountMatch = rest.match(
    /\b(?:for|amount|of)\s+([\d,.]+\s*(?:mmk|k|m)?)\b/i,
  )
  if (amountMatch) {
    amount = parseAmount(amountMatch[1] ?? '')
    rest = rest.replace(amountMatch[0], '').trim()
  }

  let title = rest
  let details = ''
  const split = rest.split(/\s+[—\-–:]\s+|\s+details?\s*:\s*/i)
  if (split.length > 1) {
    title = split[0]!.trim()
    details = split.slice(1).join(' — ').trim()
  }

  const profile = getLatestBusinessProfile()
  const record = createBusinessRecord({
    type,
    title,
    details:
      details ||
      `Saved from Business Copilot for ${analysis.input.businessName}`,
    amount,
    businessProfileId: profile?.id ?? null,
  })

  return {
    handled: true,
    reply: [
      `Created ${record.type} successfully.`,
      '',
      formatRecord(record),
      '',
      'You can say "show my notes", or "delete note <title>" (I will ask for confirmation first).',
    ].join('\n'),
  }
}

function tryRead(message: string, analysis: BusinessAnalysis): CrudResult | null {
  const text = message.trim()
  const lower = text.toLowerCase()

  if (
    /^(show|list|display|get|read|what are|what'?s)\b.*\b(my\s+)?(business\s+)?(profile|snapshot|data|numbers|metrics)\b/i.test(
      lower,
    ) ||
    /^(show|list)\s+my\s+business\b/i.test(lower)
  ) {
    const profiles = listBusinessProfiles()
    const input = analysis.input
    return {
      handled: true,
      reply: [
        `Your current business snapshot (${input.businessName}):`,
        `• Industry: ${input.industry}`,
        `• Employees: ${input.employees}`,
        `• Monthly revenue: ${formatMMK(input.monthlyRevenue)}`,
        `• Monthly expenses: ${formatMMK(input.monthlyExpenses)}`,
        `• Cash available: ${formatMMK(input.cashAvailable)}`,
        `• Outstanding payments: ${formatMMK(input.outstandingPayments)}`,
        `• Main goal: ${input.mainGoal}`,
        `• Health score: ${analysis.healthScore}/100`,
        '',
        profiles.length > 1
          ? `You have ${profiles.length} saved business profiles under this account.`
          : 'This is your active profile for Copilot answers.',
      ].join('\n'),
    }
  }

  const listRe =
    /^(?:please\s+)?(?:show|list|display|get|read)\s+(?:all\s+)?(?:my\s+)?(notes?|actions?|tasks?|goals?|expenses?|revenues?|records?)(?:\s+please)?\.?$/i
  if (listRe.test(text)) {
    const typeWord = text.match(listRe)?.[1]?.toLowerCase() ?? 'records'
    const type: BusinessRecordType | undefined = typeWord.startsWith('note')
      ? 'note'
      : typeWord.startsWith('action') || typeWord.startsWith('task')
        ? 'action'
        : typeWord.startsWith('goal')
          ? 'goal'
          : typeWord.startsWith('expense')
            ? 'expense'
            : typeWord.startsWith('revenue')
              ? 'revenue'
              : undefined

    const records = type
      ? listBusinessRecords().filter((r) => r.type === type)
      : listBusinessRecords()

    if (records.length === 0) {
      return {
        handled: true,
        reply: `You don't have any ${type ?? 'saved'} records yet. Try:\nCreate a note: Collect outstanding customer payments`,
      }
    }

    return {
      handled: true,
      reply: [
        `Found ${records.length} ${type ?? 'record'}${records.length === 1 ? '' : 's'}:`,
        '',
        ...records.map(formatRecord),
      ].join('\n'),
    }
  }

  const showOneRe =
    /^(?:please\s+)?(?:show|get|read|find|display)\s+(?:my\s+)?(note|action|task|goal|expense|revenue|record)\s+(.+)$/i
  const one = text.match(showOneRe)
  if (one) {
    const type = detectRecordType(one[1] ?? 'note')
    const { record, error } = resolveRecordQuery(one[2] ?? '', type)
    if (!record) return { handled: true, reply: error ?? 'Record not found.' }
    return {
      handled: true,
      reply: `Here is the record:\n\n${formatRecord(record)}`,
    }
  }

  return null
}

function tryUpdate(
  conversationId: string,
  message: string,
  analysis: BusinessAnalysis,
): CrudResult | null {
  const text = message.trim()

  const profileFieldRe =
    /^(?:please\s+)?(?:update|set|change)\s+(?:my\s+)?(cash(?:\s+available)?|monthly\s+revenue|revenue|monthly\s+expenses|expenses|outstanding(?:\s+(?:customer\s+)?payments?)?|employees|employee\s+count)\s+(?:to|as|=)\s+(.+)$/i
  const pf = text.match(profileFieldRe)
  if (pf) {
    const field = pf[1]!.toLowerCase()
    const rawValue = pf[2]!.trim()
    const profile = getLatestBusinessProfile()
    if (!profile) {
      return {
        handled: true,
        reply: 'No business profile found. Complete a Business Check-In first.',
      }
    }

    const patch: Partial<BusinessInput> = {}
    if (field.includes('employee')) {
      const n = Number(rawValue.replace(/[^\d.]/g, ''))
      if (!Number.isFinite(n) || n < 1) {
        return {
          handled: true,
          reply: 'Please provide a valid employee count (e.g. 8).',
        }
      }
      patch.employees = Math.round(n)
    } else {
      const amount = parseAmount(rawValue)
      if (amount == null || amount < 0) {
        return {
          handled: true,
          reply:
            'Please provide a valid amount in MMK (e.g. 1500000 or 1,500,000 MMK).',
        }
      }
      if (field.includes('cash')) patch.cashAvailable = amount
      else if (field.includes('revenue')) patch.monthlyRevenue = amount
      else if (field.includes('expense')) patch.monthlyExpenses = amount
      else if (field.includes('outstanding')) patch.outstandingPayments = amount
    }

    const label = Object.keys(patch)[0] ?? 'field'
    const previewValue =
      'employees' in patch
        ? String(patch.employees)
        : formatMMK(
            (patch.cashAvailable ??
              patch.monthlyRevenue ??
              patch.monthlyExpenses ??
              patch.outstandingPayments) as number,
          )

    const preview = `Update ${label} to ${previewValue} for ${analysis.input.businessName}?`
    setPendingCrud({
      conversationId,
      operation: 'update',
      target: 'profile',
      recordId: profile.id,
      preview,
      profilePatch: patch,
    })

    return {
      handled: true,
      reply: [
        'Please confirm this profile update:',
        preview,
        '',
        'Reply **yes** to apply the change, or **no** to cancel.',
        'Only your own business profile will be updated.',
      ].join('\n'),
    }
  }

  const statusRe =
    /^(?:please\s+)?(?:mark|set)\s+(?:my\s+)?(note|action|task|goal|expense|revenue|record)\s+(.+?)\s+(?:as\s+)?(done|open|archived|complete|completed)\.?$/i
  const st = text.match(statusRe)
  if (st) {
    const type = detectRecordType(st[1] ?? 'note')
    const { record, error } = resolveRecordQuery(st[2] ?? '', type)
    if (!record) return { handled: true, reply: error ?? 'Record not found.' }
    const statusWord = st[3]!.toLowerCase()
    const status: BusinessRecordStatus =
      statusWord.startsWith('done') || statusWord.startsWith('complete')
        ? 'done'
        : statusWord.startsWith('archive')
          ? 'archived'
          : 'open'
    const updated = updateBusinessRecord(record.id, { status })
    return {
      handled: true,
      reply: `Updated successfully.\n\n${formatRecord(updated)}`,
    }
  }

  const updateRe =
    /^(?:please\s+)?(?:update|edit|rename|change)\s+(?:my\s+)?(note|action|task|goal|expense|revenue|record)\s+(.+?)\s+(?:to|with|:)\s+(.+)$/i
  const up = text.match(updateRe)
  if (up) {
    const type = detectRecordType(up[1] ?? 'note')
    const { record, error } = resolveRecordQuery(up[2] ?? '', type)
    if (!record) return { handled: true, reply: error ?? 'Record not found.' }

    const newContent = up[3]!.trim()
    const patch: Partial<
      Pick<BusinessRecord, 'title' | 'details' | 'amount'>
    > = {}
    if (/^(details?|description)\s*:/i.test(newContent)) {
      patch.details = newContent.replace(/^(details?|description)\s*:\s*/i, '')
    } else if (/^(title|name)\s*:/i.test(newContent)) {
      patch.title = newContent.replace(/^(title|name)\s*:\s*/i, '')
    } else if (/^amount\s*:/i.test(newContent)) {
      const amt = parseAmount(newContent.replace(/^amount\s*:\s*/i, ''))
      if (amt == null) {
        return {
          handled: true,
          reply: 'Could not parse that amount. Example: amount: 500000',
        }
      }
      patch.amount = amt
    } else {
      patch.title = newContent
    }

    const updated = updateBusinessRecord(record.id, patch)
    return {
      handled: true,
      reply: `Updated successfully.\n\n${formatRecord(updated)}`,
    }
  }

  return null
}

function tryDelete(conversationId: string, message: string): CrudResult | null {
  const text = message.trim()
  const delRe =
    /^(?:please\s+)?(?:delete|remove|erase)\s+(?:my\s+)?(note|action|task|goal|expense|revenue|record)\s+(.+)$/i
  const m = text.match(delRe)
  if (!m) return null

  const type = detectRecordType(m[1] ?? 'note')
  let query = (m[2] ?? '').trim().replace(/[?.!]+$/, '')
  query = query.replace(/\s+(please|for me)$/i, '').trim()

  const { record, error } = resolveRecordQuery(query, type)
  if (!record) {
    return { handled: true, reply: error ?? 'Record not found.' }
  }

  const preview = `Delete ${record.type} "${record.title}" (${record.id})?`
  setPendingCrud({
    conversationId,
    operation: 'delete',
    target: 'record',
    recordId: record.id,
    preview,
  })

  return {
    handled: true,
    reply: [
      'Confirm delete to avoid accidental data loss:',
      preview,
      '',
      'Reply **yes** to confirm, or **no** to cancel.',
    ].join('\n'),
  }
}

/**
 * Process CRUD intents for Business Copilot chat.
 * Always scoped to the current authenticated (demo) user via store helpers.
 */
export function handleCrudMessage(options: {
  conversationId: string
  message: string
  analysis: BusinessAnalysis
}): CrudResult {
  const { conversationId, message, analysis } = options
  const text = message.trim()
  if (!text) return { handled: false, reply: '' }

  const pendingResult = handlePendingConfirmation(conversationId, text)
  if (pendingResult) return pendingResult

  try {
    const created = tryCreate(text, analysis)
    if (created) return created

    const read = tryRead(text, analysis)
    if (read) return read

    const updated = tryUpdate(conversationId, text, analysis)
    if (updated) return updated

    const deleted = tryDelete(conversationId, text)
    if (deleted) return deleted
  } catch (err) {
    return {
      handled: true,
      reply: `Error: ${err instanceof Error ? err.message : 'CRUD operation failed.'}`,
    }
  }

  return { handled: false, reply: '' }
}

export function getCrudHelpHints(): string[] {
  return [
    'Create a note: Follow up on outstanding payments',
    'Show my notes',
    'Show my business data',
  ]
}
