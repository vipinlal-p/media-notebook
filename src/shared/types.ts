export type TitleKind = 'movie' | 'series'

export interface Title {
  id: string
  title: string
  kind: TitleKind
  year: number
  rating: string
  duration: string
  genres: string[]
  description: string
  poster: string
  backdrop: string
  video: string | null
  mime: string
  featured: boolean
  kids: boolean
  ownerId: string | null
  addedAt: number
  runtimeSeconds: number
}

export interface Profile {
  id: string
  userId: string
  name: string
  avatar: string
  kids: boolean
}

export interface PublicUser {
  id: string
  email: string
}

export interface SessionPayload {
  user: PublicUser
  profiles: Profile[]
  activeProfile: Profile | null
}

export interface ProgressRecord {
  titleId: string
  seconds: number
  duration: number
  updatedAt: number
}

export interface CatalogPayload {
  titles: Title[]
  myList: string[]
  progress: ProgressRecord[]
}

export interface CatalogResponse {
  titles: Title[]
  profile: Profile
}

export interface CreateProfileInput {
  name: string
  avatar: string
  kids?: boolean
}

export interface UploadInput {
  title: string
  genre: string
  filename: string
  contentType: string
}

export interface ApiError {
  error: string
}
