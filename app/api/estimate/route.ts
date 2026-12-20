import { estimateWorkloadRequest } from '@/lib/costs/estimate-request'

export const dynamic = 'force-dynamic'
const MAX_BODY_BYTES = 65_536

function errorResponse(status: number, code: string, message: string, details?: string[]) {
  return Response.json({ error: { code, message, ...(details ? { details } : {}) } }, { status })
}

async function readBody(request: Request): Promise<{ ok: true; text: string } | { ok: false; tooLarge: boolean }> {
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_BYTES) return { ok: false, tooLarge: true }
  const reader = request.body?.getReader()
  if (!reader) return { ok: true, text: '' }
  const decoder = new TextDecoder()
  let size = 0
  let text = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > MAX_BODY_BYTES) {
        await reader.cancel()
        return { ok: false, tooLarge: true }
      }
      text += decoder.decode(value, { stream: true })
    }
    return { ok: true, text: text + decoder.decode() }
  } catch { return { ok: false, tooLarge: false } }
  finally { reader.releaseLock() }
}

export async function POST(request: Request) {
  try {
    const body = await readBody(request)
    if (!body.ok) return body.tooLarge
      ? errorResponse(413, 'REQUEST_TOO_LARGE', 'Request exceeds the 64 KiB limit.')
      : errorResponse(400, 'INVALID_JSON', 'Could not read the JSON request.')
    let input: unknown
    try { input = JSON.parse(body.text) }
    catch { return errorResponse(400, 'INVALID_JSON', 'Provide valid JSON.') }
    const result = estimateWorkloadRequest(input)
    if (!result.ok) return errorResponse(422, result.code, result.message, result.details)
    return Response.json({ ...result.estimate, currency: 'INR', period: 'month' })
  } catch {
    return errorResponse(500, 'ESTIMATE_FAILED', 'Unable to calculate the estimate.')
  }
}
