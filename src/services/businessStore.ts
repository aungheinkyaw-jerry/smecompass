import type { BusinessAnalysis, BusinessInput, BusinessProfile, StoredAnalysis } from '../types'
import { getCurrentUser } from './session'

const PROFILES_KEY = 'smecompass.businessProfiles'
const ANALYSES_KEY = 'smecompass.analyses'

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

export function listBusinessProfiles(userId = getCurrentUser().id): BusinessProfile[] {
  return readJson<BusinessProfile[]>(PROFILES_KEY, []).filter((p) => p.userId === userId)
}

export function getLatestBusinessProfile(
  userId = getCurrentUser().id,
): BusinessProfile | null {
  const profiles = listBusinessProfiles(userId)
  if (profiles.length === 0) return null
  return [...profiles].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0] ?? null
}

export function saveBusinessProfile(
  input: BusinessInput,
  userId = getCurrentUser().id,
): BusinessProfile {
  const all = readJson<BusinessProfile[]>(PROFILES_KEY, [])
  const existing = all.find(
    (p) => p.userId === userId && p.input.businessName === input.businessName,
  )
  const now = new Date().toISOString()

  if (existing) {
    const updated: BusinessProfile = { ...existing, input, updatedAt: now }
    writeJson(
      PROFILES_KEY,
      all.map((p) => (p.id === existing.id ? updated : p)),
    )
    return updated
  }

  const created: BusinessProfile = {
    id: id('biz'),
    userId,
    input,
    updatedAt: now,
  }
  writeJson(PROFILES_KEY, [...all, created])
  return created
}

export function listAnalyses(userId = getCurrentUser().id): StoredAnalysis[] {
  return readJson<StoredAnalysis[]>(ANALYSES_KEY, []).filter((a) => a.userId === userId)
}

export function getLatestAnalysis(userId = getCurrentUser().id): StoredAnalysis | null {
  const items = listAnalyses(userId)
  if (items.length === 0) return null
  return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null
}

export function saveAnalysis(
  businessProfileId: string,
  analysis: BusinessAnalysis,
  userId = getCurrentUser().id,
): StoredAnalysis {
  const all = readJson<StoredAnalysis[]>(ANALYSES_KEY, [])
  const record: StoredAnalysis = {
    id: id('analysis'),
    userId,
    businessProfileId,
    analysis,
    createdAt: new Date().toISOString(),
  }
  writeJson(ANALYSES_KEY, [...all, record])
  return record
}

/** Persist snapshot + analysis after check-in / demo */
export function persistBusinessSnapshot(analysis: BusinessAnalysis): {
  profile: BusinessProfile
  stored: StoredAnalysis
} {
  const profile = saveBusinessProfile(analysis.input)
  const stored = saveAnalysis(profile.id, analysis)
  return { profile, stored }
}
