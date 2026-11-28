import type {
  ApiError,
  CatalogResponse,
  CreateProfileInput,
  ProgressRecord,
  PublicUser,
  SessionPayload,
  Title,
  UploadInput,
} from '../shared/types'

export type SessionResponse = Omit<SessionPayload, 'user'> & { user: PublicUser | null }
export type CatalogData = CatalogResponse & {
  myList: string[]
  progress: ProgressRecord[]
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      credentials: 'same-origin',
      ...init,
      headers: {
        ...(init?.body instanceof Blob || init?.body instanceof ArrayBuffer
          ? {}
          : { 'Content-Type': 'application/json' }),
        ...init?.headers,
      },
    })
  } catch {
    throw new Error('Cannot reach the server. Check your connection and try again.')
  }

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiError | null
    throw new Error(body?.error ?? `Request failed (${response.status})`)
  }
  return response.json() as Promise<T>
}

export const api = {
  session: () => request<SessionResponse>('/session'),
  login: (email: string, password: string) =>
    request<SessionPayload>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  signup: (email: string, password: string, name: string) =>
    request<SessionPayload>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, password, name }),
    }),
  logout: () => request<{ ok: boolean }>('/auth/logout', { method: 'POST' }),
  selectProfile: (profileId: string) =>
    request<SessionPayload>('/profiles/select', {
      method: 'POST',
      body: JSON.stringify({ profileId }),
    }),
  addProfile: (input: CreateProfileInput) =>
    request<SessionPayload>('/profiles', { method: 'POST', body: JSON.stringify(input) }),
  updateProfile: (id: string, input: Partial<CreateProfileInput>) =>
    request<SessionPayload>(`/profiles/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    }),
  deleteProfile: (id: string) =>
    request<SessionPayload>(`/profiles/${id}`, { method: 'DELETE' }),
  catalog: () => request<CatalogData>('/catalog'),
  addToList: (id: string) => request<{ ok: boolean }>(`/my-list/${id}`, { method: 'POST' }),
  removeFromList: (id: string) => request<{ ok: boolean }>(`/my-list/${id}`, { method: 'DELETE' }),
  saveProgress: (id: string, seconds: number, duration: number) =>
    request<{ ok: boolean }>(`/progress/${id}`, {
      method: 'POST',
      body: JSON.stringify({ seconds, duration }),
    }),
  deleteUpload: (id: string) => request<{ ok: boolean }>(`/media/${id}`, { method: 'DELETE' }),
}

export async function uploadMedia(
  file: File,
  input: UploadInput & { kids: boolean },
): Promise<{ title: Title }> {
  const headers: Record<string, string> = {
    'Content-Type': file.type || 'application/octet-stream',
    'x-title': encodeURIComponent(input.title),
    'x-genre': encodeURIComponent(input.genre),
    'x-content-type': encodeURIComponent(file.type || 'application/octet-stream'),
    'x-filename': encodeURIComponent(input.filename),
    'x-kids': String(input.kids),
  }
  let response: Response
  try {
    response = await fetch('/api/media/upload', {
      method: 'POST',
      credentials: 'same-origin',
      headers,
      body: file,
    })
  } catch {
    throw new Error('Upload failed. Check your connection and try again.')
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ApiError | null
    throw new Error(body?.error ?? 'Upload failed.')
  }
  return response.json() as Promise<{ title: Title }>
}
