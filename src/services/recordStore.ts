import type {
  BusinessRecord,
  BusinessRecordStatus,
  BusinessRecordType,
} from '../types'
import { assertOwned, getCurrentUser } from './session'

const RECORDS_KEY = 'smecompass.businessRecords'

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value))
}

function id(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

export function listBusinessRecords(
  userId = getCurrentUser().id,
): BusinessRecord[] {
  return readJson<BusinessRecord[]>(RECORDS_KEY, [])
    .filter((r) => r.userId === userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export function getBusinessRecord(
  recordId: string,
  userId = getCurrentUser().id,
): BusinessRecord | null {
  const record = readJson<BusinessRecord[]>(RECORDS_KEY, []).find(
    (r) => r.id === recordId,
  )
  if (!record) return null
  assertOwned(record.userId, userId)
  return record
}

export function findBusinessRecords(
  query: string,
  userId = getCurrentUser().id,
  type?: BusinessRecordType,
): BusinessRecord[] {
  const q = query.trim().toLowerCase()
  return listBusinessRecords(userId).filter((r) => {
    if (type && r.type !== type) return false
    if (!q) return true
    return (
      r.title.toLowerCase().includes(q) ||
      r.details.toLowerCase().includes(q) ||
      r.id.toLowerCase().includes(q)
    )
  })
}

export function createBusinessRecord(input: {
  type: BusinessRecordType
  title: string
  details?: string
  amount?: number | null
  status?: BusinessRecordStatus
  businessProfileId?: string | null
  userId?: string
}): BusinessRecord {
  const userId = input.userId ?? getCurrentUser().id
  const now = new Date().toISOString()
  const record: BusinessRecord = {
    id: id('rec'),
    userId,
    businessProfileId: input.businessProfileId ?? null,
    type: input.type,
    title: input.title.trim(),
    details: (input.details ?? '').trim(),
    amount: input.amount ?? null,
    status: input.status ?? 'open',
    createdAt: now,
    updatedAt: now,
  }
  const all = readJson<BusinessRecord[]>(RECORDS_KEY, [])
  writeJson(RECORDS_KEY, [...all, record])
  return record
}

export function updateBusinessRecord(
  recordId: string,
  patch: Partial<
    Pick<
      BusinessRecord,
      'title' | 'details' | 'amount' | 'status' | 'type' | 'businessProfileId'
    >
  >,
  userId = getCurrentUser().id,
): BusinessRecord {
  const all = readJson<BusinessRecord[]>(RECORDS_KEY, [])
  const idx = all.findIndex((r) => r.id === recordId)
  if (idx < 0) throw new Error('Record not found')
  assertOwned(all[idx]!.userId, userId)

  const updated: BusinessRecord = {
    ...all[idx]!,
    ...patch,
    title: patch.title !== undefined ? patch.title.trim() : all[idx]!.title,
    details:
      patch.details !== undefined ? patch.details.trim() : all[idx]!.details,
    updatedAt: new Date().toISOString(),
  }
  all[idx] = updated
  writeJson(RECORDS_KEY, all)
  return updated
}

export function deleteBusinessRecord(
  recordId: string,
  userId = getCurrentUser().id,
): BusinessRecord {
  const all = readJson<BusinessRecord[]>(RECORDS_KEY, [])
  const record = all.find((r) => r.id === recordId)
  if (!record) throw new Error('Record not found')
  assertOwned(record.userId, userId)
  writeJson(
    RECORDS_KEY,
    all.filter((r) => r.id !== recordId),
  )
  return record
}
