import type { Conversation, Message } from '../types'
import { assertOwned, getCurrentUser } from './session'

const CONV_KEY = 'smecompass.conversations'
const MSG_KEY = 'smecompass.messages'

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

function titleFromMessage(content: string): string {
  const clean = content.trim().replace(/\s+/g, ' ')
  if (clean.length <= 48) return clean
  return `${clean.slice(0, 45)}…`
}

export function listConversations(userId = getCurrentUser().id): Conversation[] {
  return readJson<Conversation[]>(CONV_KEY, [])
    .filter((c) => c.userId === userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export function getConversation(
  conversationId: string,
  userId = getCurrentUser().id,
): Conversation | null {
  const conv = readJson<Conversation[]>(CONV_KEY, []).find((c) => c.id === conversationId)
  if (!conv) return null
  assertOwned(conv.userId, userId)
  return conv
}

export function createConversation(options?: {
  title?: string
  businessProfileId?: string | null
  analysisId?: string | null
  userId?: string
}): Conversation {
  const userId = options?.userId ?? getCurrentUser().id
  const now = new Date().toISOString()
  const conv: Conversation = {
    id: id('conv'),
    userId,
    businessProfileId: options?.businessProfileId ?? null,
    analysisId: options?.analysisId ?? null,
    title: options?.title ?? 'New conversation',
    createdAt: now,
    updatedAt: now,
  }
  const all = readJson<Conversation[]>(CONV_KEY, [])
  writeJson(CONV_KEY, [...all, conv])
  return conv
}

export function renameConversation(
  conversationId: string,
  title: string,
  userId = getCurrentUser().id,
): Conversation {
  const all = readJson<Conversation[]>(CONV_KEY, [])
  const idx = all.findIndex((c) => c.id === conversationId)
  if (idx < 0) throw new Error('Conversation not found')
  assertOwned(all[idx]!.userId, userId)
  const updated: Conversation = {
    ...all[idx]!,
    title,
    updatedAt: new Date().toISOString(),
  }
  all[idx] = updated
  writeJson(CONV_KEY, all)
  return updated
}

export function touchConversation(
  conversationId: string,
  userId = getCurrentUser().id,
): void {
  const all = readJson<Conversation[]>(CONV_KEY, [])
  const idx = all.findIndex((c) => c.id === conversationId)
  if (idx < 0) return
  assertOwned(all[idx]!.userId, userId)
  all[idx] = { ...all[idx]!, updatedAt: new Date().toISOString() }
  writeJson(CONV_KEY, all)
}

export function deleteConversation(
  conversationId: string,
  userId = getCurrentUser().id,
): void {
  const all = readJson<Conversation[]>(CONV_KEY, [])
  const conv = all.find((c) => c.id === conversationId)
  if (!conv) return
  assertOwned(conv.userId, userId)
  writeJson(
    CONV_KEY,
    all.filter((c) => c.id !== conversationId),
  )
  const msgs = readJson<Message[]>(MSG_KEY, [])
  writeJson(
    MSG_KEY,
    msgs.filter((m) => m.conversationId !== conversationId),
  )
}

export function listMessages(
  conversationId: string,
  userId = getCurrentUser().id,
): Message[] {
  const conv = getConversation(conversationId, userId)
  if (!conv) return []
  return readJson<Message[]>(MSG_KEY, [])
    .filter((m) => m.conversationId === conversationId && m.userId === userId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export function saveMessage(input: {
  conversationId: string
  role: 'user' | 'assistant'
  content: string
  userId?: string
}): Message {
  const userId = input.userId ?? getCurrentUser().id
  const conv = getConversation(input.conversationId, userId)
  if (!conv) throw new Error('Conversation not found')

  const message: Message = {
    id: id('msg'),
    conversationId: input.conversationId,
    userId,
    role: input.role,
    content: input.content,
    createdAt: new Date().toISOString(),
  }

  const msgs = readJson<Message[]>(MSG_KEY, [])
  writeJson(MSG_KEY, [...msgs, message])

  if (input.role === 'user' && conv.title === 'New conversation') {
    renameConversation(conv.id, titleFromMessage(input.content), userId)
  } else {
    touchConversation(conv.id, userId)
  }

  return message
}

export function loadConversationHistory(
  conversationId: string,
  userId = getCurrentUser().id,
): { conversation: Conversation; messages: Message[] } | null {
  const conversation = getConversation(conversationId, userId)
  if (!conversation) return null
  return { conversation, messages: listMessages(conversationId, userId) }
}
