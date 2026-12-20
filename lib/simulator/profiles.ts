import { CLOUDWISE_RATE_CARD } from '@/lib/costs/rate-card'
import type { VmProfile } from './types'

export type VmProfileName = (typeof CLOUDWISE_RATE_CARD.iaas)[number]['name']
export const VM_PROFILES = CLOUDWISE_RATE_CARD.iaas
export const DEFAULT_VM_PROFILE: VmProfileName = 'Medium'

/** Resolve a user-selected profile without consulting traffic. */
export function getVmProfile(name: unknown): VmProfile | undefined {
  const profile = VM_PROFILES.find((item) => item.name === name)
  return profile ? { ...profile } : undefined
}
