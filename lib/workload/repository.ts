import { validateWorkload } from './validation'
import type { SavedWorkload, WorkloadFieldErrors, WorkloadFormValues, WorkloadStore } from './types'
import {
  APPLICATION_CATEGORIES,
  AVAILABILITY_REQUIREMENTS,
  DATA_SENSITIVITY_LEVELS,
  OS_CONTROL_LEVELS,
} from './types'

/** localStorage key. A future Neon repository will not use this key. */
export const WORKLOAD_STORAGE_KEY = 'stratos.workloads.v1'

const CHANGE_EVENT = 'stratos-workloads-change'

/**
 * Persistence seam for workloads.
 * UI code depends on this interface, not on localStorage.
 * Swap in a Neon PostgreSQL implementation with `setWorkloadRepository`
 * and leave the workload screens unchanged.
 */
export interface WorkloadRepository {
  list(): Promise<SavedWorkload[]>
  get(id: string): Promise<SavedWorkload | null>
  getActive(): Promise<SavedWorkload | null>
  save(input: WorkloadFormValues, existingId?: string, options?: { activate?: boolean }): Promise<SavedWorkload>
  delete(id: string): Promise<void>
  setActive(id: string): Promise<SavedWorkload>
}

export class WorkloadValidationError extends Error {
  readonly errors: WorkloadFieldErrors

  constructor(errors: WorkloadFieldErrors) {
    super('Workload is incomplete.')
    this.name = 'WorkloadValidationError'
    this.errors = errors
  }
}

export class WorkloadPersistenceError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'WorkloadPersistenceError'
  }
}

const localWorkloadRepository: WorkloadRepository = {
  async list() {
    return readStore().workloads.slice().sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
  },

  async get(id) {
    return readStore().workloads.find((workload) => workload.id === id) ?? null
  },

  async getActive() {
    const store = readStore()
    if (!store.activeId) return null
    return store.workloads.find((workload) => workload.id === store.activeId) ?? null
  },

  async save(input, existingId, options) {
    const result = validateWorkload(input)
    if (!result.ok) throw new WorkloadValidationError(result.errors)

    const store = readStore()
    const now = new Date().toISOString()

    if (existingId) {
      const index = store.workloads.findIndex((workload) => workload.id === existingId)
      if (index === -1) {
        throw new WorkloadPersistenceError('This workload no longer exists in this browser.')
      }
      const current = store.workloads[index]
      if (!current) throw new WorkloadPersistenceError('This workload no longer exists in this browser.')
      const updated: SavedWorkload = {
        ...result.value,
        id: current.id,
        createdAt: current.createdAt,
        updatedAt: now,
      }
      store.workloads[index] = updated
      if (options?.activate !== false) store.activeId = updated.id
      writeStore(store)
      return updated
    }

    const created: SavedWorkload = {
      ...result.value,
      id: createId(),
      createdAt: now,
      updatedAt: now,
    }
    store.workloads.unshift(created)
    if (options?.activate !== false) store.activeId = created.id
    writeStore(store)
    return created
  },

  async delete(id) {
    const store = readStore()
    store.workloads = store.workloads.filter((workload) => workload.id !== id)
    if (store.activeId === id) store.activeId = null
    writeStore(store)
  },

  async setActive(id) {
    const store = readStore()
    const match = store.workloads.find((workload) => workload.id === id)
    if (!match) throw new WorkloadPersistenceError('That workload is no longer saved in this browser.')
    store.activeId = match.id
    writeStore(store)
    return match
  },
}

let currentRepository: WorkloadRepository = localWorkloadRepository

export function getWorkloadRepository(): WorkloadRepository {
  return currentRepository
}

export function setWorkloadRepository(repository: WorkloadRepository) {
  currentRepository = repository
}

/** Active workload for later Recommendations, Costs, and Simulator screens. Browser-only until a server repository is installed. */
export async function getActiveWorkload(): Promise<SavedWorkload | null> {
  return getWorkloadRepository().getActive()
}

export function subscribeWorkloadChanges(listener: () => void): () => void {
  if (typeof window === 'undefined') return () => {}
  const onCustom = () => listener()
  const onStorage = (event: StorageEvent) => {
    if (event.key === WORKLOAD_STORAGE_KEY) listener()
  }
  window.addEventListener(CHANGE_EVENT, onCustom)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(CHANGE_EVENT, onCustom)
    window.removeEventListener('storage', onStorage)
  }
}

function browserStorage(): Storage | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function emptyStore(): WorkloadStore {
  return { version: 1, activeId: null, workloads: [] }
}

function readStore(): WorkloadStore {
  const storage = browserStorage()
  if (!storage) {
    throw new WorkloadPersistenceError('Workload storage is only available in the browser.')
  }
  let raw: string | null
  try {
    raw = storage.getItem(WORKLOAD_STORAGE_KEY)
  } catch {
    throw new WorkloadPersistenceError('Saved workloads could not be read.')
  }
  if (!raw) return emptyStore()

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new WorkloadPersistenceError('Saved workloads could not be read.')
  }
  if (!isStore(parsed)) {
    throw new WorkloadPersistenceError('Saved workloads are in an unexpected format and were left untouched.')
  }
  return parsed
}

function writeStore(store: WorkloadStore) {
  const storage = browserStorage()
  if (!storage) {
    throw new WorkloadPersistenceError('Workload storage is only available in the browser.')
  }
  try {
    storage.setItem(WORKLOAD_STORAGE_KEY, JSON.stringify(store))
  } catch {
    throw new WorkloadPersistenceError('Could not save. Browser storage may be full or blocked.')
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `wl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
}

function isStore(value: unknown): value is WorkloadStore {
  if (!isRecord(value) || value.version !== 1) return false
  if (value.activeId !== null && typeof value.activeId !== 'string') return false
  if (!Array.isArray(value.workloads) || !value.workloads.every(isSavedWorkload)) return false
  return true
}

function isSavedWorkload(value: unknown): value is SavedWorkload {
  if (!isRecord(value)) return false
  if (!isNonEmptyString(value.id) || !isNonEmptyString(value.createdAt) || !isNonEmptyString(value.updatedAt)) return false
  if (typeof value.name !== 'string' || typeof value.description !== 'string') return false
  if (!isMember(value.category, APPLICATION_CATEGORIES)) return false
  if (!isMember(value.availability, AVAILABILITY_REQUIREMENTS)) return false
  if (!isMember(value.dataSensitivity, DATA_SENSITIVITY_LEVELS)) return false
  if (!isMember(value.osControl, OS_CONTROL_LEVELS)) return false
  if (value.trafficPattern !== 'custom' && value.trafficPattern !== 'steady' && value.trafficPattern !== 'daytime-peak' && value.trafficPattern !== 'evening-peak' && value.trafficPattern !== 'highly-variable') {
    return false
  }
  if (typeof value.campusDataResidency !== 'boolean') return false
  const numbers = [
    value.dailyActiveUsers,
    value.peakConcurrentUsers,
    value.averageRequestsPerSecond,
    value.averageProcessingMs,
    value.cpuCores,
    value.ramGb,
    value.storageGb,
    value.monthlyOutboundGb,
    value.monthlyBudgetInr,
  ]
  if (!numbers.every(isFiniteNumber)) return false
  if (!Array.isArray(value.hourlyRequestsPerSecond) || value.hourlyRequestsPerSecond.length !== 24) return false
  return value.hourlyRequestsPerSecond.every((hour) => isFiniteNumber(hour) && hour >= 0)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0
}

function isMember<T extends string>(value: unknown, options: readonly T[]): value is T {
  return typeof value === 'string' && (options as readonly string[]).includes(value)
}
