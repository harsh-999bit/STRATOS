'use client'

import { useEffect, useState } from 'react'
import { WorkloadPersistenceError, getWorkloadRepository, subscribeWorkloadChanges } from './repository'
import type { SavedWorkload } from './types'

/**
 * Reads the workload marked active in this browser.
 * Recommendations, Costs, and Simulator can call this without knowing how workloads are stored.
 */
export function useActiveWorkload(): {
  ready: boolean
  workload: SavedWorkload | null
  error: string | null
} {
  const [ready, setReady] = useState(false)
  const [workload, setWorkload] = useState<SavedWorkload | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const active = await getWorkloadRepository().getActive()
        if (cancelled) return
        setWorkload(active)
        setError(null)
        setReady(true)
      } catch (caught) {
        if (cancelled) return
        setWorkload(null)
        setError(caught instanceof WorkloadPersistenceError ? caught.message : 'Could not read the active workload.')
        setReady(true)
      }
    }

    void load()
    const unsubscribe = subscribeWorkloadChanges(() => {
      void load()
    })
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [])

  return { ready, workload, error }
}
