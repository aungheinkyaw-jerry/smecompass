import type { PendingCrudAction } from '../types'
import { assertOwned, getCurrentUser } from './session'

const PENDING_KEY = 'smecompass.pendingCrud'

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

export function getPendingCrud(
  conversationId: string,
  userId = getCurrentUser().id,
): PendingCrudAction | null {
  const all = readJson<PendingCrudAction[]>(PENDING_KEY, [])
  const pending = all.find(
    (p) => p.conversationId === conversationId && p.userId === userId,
  )
  if (!pending) return null
  assertOwned(pending.userId, userId)
  return pending
}

export function setPendingCrud(
  action: Omit<PendingCrudAction, 'id' | 'createdAt' | 'userId'> & {
    userId?: string
  },
): PendingCrudAction {
  const userId = action.userId ?? getCurrentUser().id
  const pending: PendingCrudAction = {
    ...action,
    id: id('pending'),
    userId,
    createdAt: new Date().toISOString(),
  }
  const others = readJson<PendingCrudAction[]>(PENDING_KEY, []).filter(
    (p) => !(p.conversationId === pending.conversationId && p.userId === userId),
  )
  writeJson(PENDING_KEY, [...others, pending])
  return pending
}

export function clearPendingCrud(
  conversationId: string,
  userId = getCurrentUser().id,
): void {
  writeJson(
    PENDING_KEY,
    readJson<PendingCrudAction[]>(PENDING_KEY, []).filter(
      (p) => !(p.conversationId === conversationId && p.userId === userId),
    ),
  )
}
