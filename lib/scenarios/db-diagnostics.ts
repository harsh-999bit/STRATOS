type Failure = {
  category: string
  sqlState?: string
  networkCode?: string
  httpStatus?: number
}

const sqlFailures: Record<string, string> = {
  '42P01': 'missing_table',
  '42703': 'missing_column',
  '42501': 'insufficient_privileges',
  '28P01': 'authentication_failed',
  '28000': 'authentication_failed',
  '3D000': 'database_not_found',
  '08000': 'connection_failed',
  '08001': 'connection_failed',
  '08003': 'connection_failed',
  '08006': 'connection_failed',
  '53300': 'connection_limit',
  '57P01': 'database_unavailable',
  '57014': 'query_cancelled',
}
const networkCodes = new Set(['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'UND_ERR_CONNECT_TIMEOUT'])
const record = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null ? value as Record<string, unknown> : {}

/** Only emit known codes. Driver messages and causes can contain connection strings. */
export function describeDatabaseFailure(error: unknown): Failure {
  const root = record(error)
  const source = record(root.sourceError)
  const cause = record(root.cause)
  const nested = record(source.cause)
  const codes = [root.code, source.code, cause.code, nested.code]
  const sqlState = codes.find((code): code is string => typeof code === 'string' && Object.hasOwn(sqlFailures, code))
  const networkCode = codes.find((code): code is string => typeof code === 'string' && networkCodes.has(code))
  const status = root.statusCode ?? root.status
  const httpStatus = typeof status === 'number' && Number.isInteger(status) && status >= 400 && status <= 599 ? status : undefined
  return {
    category: sqlState ? sqlFailures[sqlState] : networkCode ? 'network_error' : httpStatus ? 'upstream_http_error' : 'query_failed',
    ...(sqlState ? { sqlState } : {}),
    ...(networkCode ? { networkCode } : {}),
    ...(httpStatus ? { httpStatus } : {}),
  }
}

export function logScenarioDatabaseFailure(stage: 'configuration' | 'query', category: string, details?: Failure, operation?: string) {
  console.error('[scenarios.db]', { stage, category, ...details, ...(operation ? { operation } : {}) })
}
