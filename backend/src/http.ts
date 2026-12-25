export class HttpError extends Error {
  /** `code` lets the admin react: 'confirm' asks for the password again, 'secure' opens the two-step setup. */
  constructor(public status: number, message: string, public fields?: Record<string, string>, public code?: string) { super(message) }
}
export const bad = (message: string, fields?: Record<string, string>) => new HttpError(400, message, fields)
export const notFound = (what = 'Not found') => new HttpError(404, what)
