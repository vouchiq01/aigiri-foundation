export class HttpError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>) { super(message) }
}
export const bad = (message: string, fields?: Record<string, string>) => new HttpError(400, message, fields)
export const notFound = (what = 'Not found') => new HttpError(404, what)
