export class ApiError extends Error { constructor(message: string, public status: number, public fields: Record<string, string> = {}) { super(message) } }

export async function api<T = any>(method: string, url: string, body?: unknown): Promise<T> {
  const form = typeof FormData !== 'undefined' && body instanceof FormData
  let r: Response
  try {
    r = await fetch(url, { method, headers: { ...(url.startsWith('/api/admin') ? { 'x-aigiri-admin': '1' } : {}), ...(body !== undefined && !form ? { 'Content-Type': 'application/json' } : {}) }, body: body === undefined ? undefined : form ? (body as FormData) : JSON.stringify(body) })
  } catch { throw new ApiError('No connection. Please check your internet and try again.', 0) }
  const j = await r.json().catch(() => null)
  if (!r.ok) throw new ApiError(j?.error ?? 'The server is not answering. Please try again in a minute.', r.status, j?.fields ?? {})
  return j as T
}
