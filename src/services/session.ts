import type { User } from '../types'

/** Demo user for MVP — swap for real auth later without changing store APIs */
export const DEMO_USER: User = {
  id: 'demo-user-1',
  name: 'Demo Owner',
  email: 'demo@smecompass.app',
  isDemo: true,
}

export function getCurrentUser(): User {
  return DEMO_USER
}

export function assertOwned(resourceUserId: string, currentUserId: string): void {
  if (resourceUserId !== currentUserId) {
    throw new Error('Access denied: this conversation belongs to another user.')
  }
}
