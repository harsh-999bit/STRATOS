/** Deployment metadata only. Return null when the platform supplies no full SHA. */
export function healthResponse(env: NodeJS.ProcessEnv = process.env) {
  const commit = [env.VERCEL_GIT_COMMIT_SHA, env.GIT_COMMIT_SHA]
    .find((value) => typeof value === 'string' && /^(?:[a-f0-9]{40}|[a-f0-9]{64})$/i.test(value))
  return { roll_no: '2500320100520', problem: 2, commit: commit ?? null }
}
