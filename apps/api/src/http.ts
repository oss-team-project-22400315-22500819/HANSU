import type { ApiError } from '@hansu/shared'

export function json(data: unknown, status = 200): Response {
  return Response.json(data, { status })
}

export function error(message: string, status: number): Response {
  const body: ApiError = { error: message }
  return Response.json(body, { status })
}

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await req.json()
    return body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : null
  } catch {
    return null
  }
}

/** 클라이언트가 요청을 끊음 (nginx 관례) */
export const CLIENT_CLOSED = 499
