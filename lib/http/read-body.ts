/** Read a request while enforcing a byte limit even without Content-Length. */
export async function readLimitedBody(request: Request, limit: number): Promise<
  { ok: true; text: string } | { ok: false; tooLarge: boolean }
> {
  if (Number(request.headers.get('content-length') ?? 0) > limit) return { ok: false, tooLarge: true }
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
      if (size > limit) {
        await reader.cancel().catch(() => {})
        return { ok: false, tooLarge: true }
      }
      text += decoder.decode(value, { stream: true })
    }
    return { ok: true, text: text + decoder.decode() }
  } catch { return { ok: false, tooLarge: false } }
  finally { reader.releaseLock() }
}
