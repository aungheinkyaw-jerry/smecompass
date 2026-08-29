import type { HealthLevel } from '../types'

export function healthLabel(level: HealthLevel): string {
  switch (level) {
    case 'strong':
      return 'Strong'
    case 'stable':
      return 'Stable'
    case 'watch':
      return 'Needs attention'
    case 'at-risk':
      return 'At risk'
  }
}

export function healthTone(level: HealthLevel): string {
  switch (level) {
    case 'strong':
      return 'text-good'
    case 'stable':
      return 'text-accent'
    case 'watch':
      return 'text-warn'
    case 'at-risk':
      return 'text-danger'
  }
}

export function healthBadge(level: HealthLevel): string {
  switch (level) {
    case 'strong':
      return 'bg-good/10 text-good border-good/25'
    case 'stable':
      return 'bg-accent/10 text-accent border-accent/25'
    case 'watch':
      return 'bg-warn/10 text-warn border-warn/25'
    case 'at-risk':
      return 'bg-danger/10 text-danger border-danger/25'
  }
}
