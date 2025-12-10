'use client'

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

const DEFAULT_API_BASE =
  process.env.NODE_ENV === 'production' ? '/api' : 'http://localhost:3001/api'

const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? DEFAULT_API_BASE).replace(/\/$/, '')

let authToken: string | null = null

export class APIError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'APIError'
    this.status = status
  }
}

const toJson = (value: unknown) => {
  try {
    return typeof value === 'string' ? JSON.parse(value) : value
  } catch {
    return value
  }
}

async function request<T>(
  path: string,
  options: RequestInit & { method?: HttpMethod } = {}
): Promise<T> {
  const url = `${API_BASE}${path}`
  const headers = new Headers(options.headers)

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  if (authToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${authToken}`)
  }

  const response = await fetch(url, {
    ...options,
    headers,
  })

  const text = await response.text()
  const data = text ? toJson(text) : undefined

  if (!response.ok) {
    const message =
      typeof data === 'string'
        ? data
        : (data as { error?: string })?.error ?? response.statusText

    throw new APIError(message, response.status)
  }

  return data as T
}

export const setAuthToken = (token: string | null) => {
  authToken = token
}

interface AuthPayload {
  token: string
  user: {
    id: string
    email: string
    name?: string | null
  }
}

export const authAPI = {
  signIn(email: string, password: string) {
    return request<AuthPayload>('/auth/signin', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  },
  signUp(name: string, email: string, password: string) {
    return request<AuthPayload>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    })
  },
}

interface WishlistItemInput {
  title: string
  description?: string
  priority?: string | null
  link?: string | null
}

interface WishlistSummary {
  id: string
  name: string
  description?: string | null
  status: string
  accessLevel: string
  shareUrl: string
  createdAt: string
  _count: {
    items: number
  }
}

export const wishlistsAPI = {
  getWishlists() {
    return request<{ wishlists: WishlistSummary[] }>('/wishlists')
  },
  createWishlist(payload: {
    name: string
    description?: string
    occasion?: string
    expiresAt?: string
    accessLevel: 'public' | 'protected' | 'private'
    password?: string
    items: WishlistItemInput[]
  }) {
    return request('/wishlists', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
}
