export class ApiError extends Error { constructor(message: string, public status: number, public fields: Record<string, string> = {}, public code = '') { super(message) } }

/** Set by the admin: shows "Confirm it is you" and answers true once the person has done so. */
export const confirmIdentity: { ask: null | (() => Promise<boolean>) } = { ask: null }

export async function api<T = any>(method: string, url: string, body?: unknown): Promise<T> {
  const form = typeof FormData !== 'undefined' && body instanceof FormData
  let r: Response
  try {
    r = await fetch(url, { method, headers: { ...(url.startsWith('/api/admin') ? { 'x-aigiri-admin': '1' } : {}), ...(body !== undefined && !form ? { 'Content-Type': 'application/json' } : {}) }, body: body === undefined ? undefined : form ? (body as FormData) : JSON.stringify(body) })
  } catch { throw new ApiError('No connection. Please check your internet and try again.', 0) }
  const j = await r.json().catch(() => null)
  if (j?.code === 'confirm' && confirmIdentity.ask) {
    if (await confirmIdentity.ask()) return api(method, url, body)
    throw new ApiError('Not saved, because it was not confirmed', 403)
  }
  if (!r.ok) throw new ApiError(j?.error ?? 'The server is not answering. Please try again in a minute.', r.status, j?.fields ?? {}, j?.code)
  return j as T
}
