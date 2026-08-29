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

export function getBusinessProfile(
  profileId: string,
  userId = getCurrentUser().id,
): BusinessProfile | null {
  const profile = readJson<BusinessProfile[]>(PROFILES_KEY, []).find((p) => p.id === profileId)
  if (!profile) return null
  if (profile.userId !== userId) {
    throw new Error('Access denied: this business profile belongs to another user.')
  }
  return profile
}

export function getLatestBusinessProfile(
  userId = getCurrentUser().id,
): BusinessProfile | null {
  const profiles = listBusinessProfiles(userId)
  if (profiles.length === 0) return null
  return [...profiles].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0] ?? null
}

export function createBusinessProfile(
  input: BusinessInput,
  userId = getCurrentUser().id,
): BusinessProfile {
  const created: BusinessProfile = {
    id: id('biz'),
    userId,
    input,
    updatedAt: new Date().toISOString(),
  }
  const all = readJson<BusinessProfile[]>(PROFILES_KEY, [])
  writeJson(PROFILES_KEY, [...all, created])
  return created
}

export function updateBusinessProfile(
  profileId: string,
  inputPatch: Partial<BusinessInput>,
  userId = getCurrentUser().id,
): BusinessProfile {
  const all = readJson<BusinessProfile[]>(PROFILES_KEY, [])
  const idx = all.findIndex((p) => p.id === profileId)
  if (idx < 0) throw new Error('Business profile not found')
  if (all[idx]!.userId !== userId) {
    throw new Error('Access denied: this business profile belongs to another user.')
  }
  const updated: BusinessProfile = {
    ...all[idx]!,
    input: { ...all[idx]!.input, ...inputPatch },
    updatedAt: new Date().toISOString(),
  }
  all[idx] = updated
  writeJson(PROFILES_KEY, all)
  return updated
}

export function deleteBusinessProfile(
  profileId: string,
  userId = getCurrentUser().id,
): BusinessProfile {
  const all = readJson<BusinessProfile[]>(PROFILES_KEY, [])
  const profile = all.find((p) => p.id === profileId)
  if (!profile) throw new Error('Business profile not found')
  if (profile.userId !== userId) {
    throw new Error('Access denied: this business profile belongs to another user.')
  }
  writeJson(
    PROFILES_KEY,
    all.filter((p) => p.id !== profileId),
  )
  // Cascade analyses for this profile owned by the same user
  const analyses = readJson<StoredAnalysis[]>(ANALYSES_KEY, [])
  writeJson(
    ANALYSES_KEY,
    analyses.filter(
      (a) => !(a.businessProfileId === profileId && a.userId === userId),
    ),
  )
  return profile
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

  return createBusinessProfile(input, userId)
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
