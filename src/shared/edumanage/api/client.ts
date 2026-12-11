import axios, { AxiosError, type AxiosRequestConfig } from 'axios'

export const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

const TOKEN_KEY = 'edumanage.token'
export const UNAUTHORIZED_EVENT = 'edumanage:unauthorized'

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY) ?? sessionStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token: string | null, remember = false) {
  try {
    localStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(TOKEN_KEY)
    if (token) {
      ;(remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token)
    }
  } catch {
    /* storage unavailable */
  }
}

export class ApiError extends Error {
  status: number
  errors?: Record<string, string> | null

  constructor(status: number, message: string, errors?: Record<string, string> | null) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
})

apiClient.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; errors?: Record<string, string> }>) => {
    const status = error.response?.status ?? 0
    const message =
      error.response?.data?.message ||
      error.message ||
      'Unable to reach the server.'
    const fieldErrors = error.response?.data?.errors ?? null

    if (status === 401 && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT))
    }

    return Promise.reject(new ApiError(status, message, fieldErrors))
  },
)

export type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  json?: unknown
  body?: BodyInit | FormData
  headers?: Record<string, string>
  params?: Record<string, string | number | undefined>
}

export async function request<T>(path: string, init: RequestOptions = {}): Promise<T> {
  const config: AxiosRequestConfig = {
    url: path,
    method: init.method ?? 'GET',
    headers: init.headers,
    params: init.params,
    data: init.json !== undefined ? init.json : init.body,
  }

  const res = await apiClient.request<T>(config)
  return res.data
}
