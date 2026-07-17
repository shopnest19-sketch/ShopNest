// Thin fetch wrapper for talking to hexanova-backend.
// Backend and frontend now deploy as one Railway service on one origin, so
// the default is a relative path (same host). VITE_API_URL only needs to be
// set if you're pointing this build at a backend on a different origin.
// (?? not || because an intentionally-empty string is a valid value.)
const API_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:4000' : '')

let userToken = localStorage.getItem('hexanova_token') || null
let adminToken = localStorage.getItem('hexanova_admin_token') || null

export function setUserToken(token) {
  userToken = token
  if (token) localStorage.setItem('hexanova_token', token)
  else localStorage.removeItem('hexanova_token')
}
export function setAdminToken(token) {
  adminToken = token
  if (token) localStorage.setItem('hexanova_admin_token', token)
  else localStorage.removeItem('hexanova_admin_token')
}
export function getUserToken() { return userToken }
export function getAdminToken() { return adminToken }

async function request(path, { method = 'GET', body, asAdmin = false } = {}) {
  const token = asAdmin ? adminToken : userToken
  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })

  let data = null
  const text = await res.text()
  if (text) {
    try { data = JSON.parse(text) } catch { data = null }
  }

  if (!res.ok) {
    const message = (data && data.error) || 'A server error occurred. Please try again.'
    const err = new Error(message)
    err.status = res.status
    err.data = data
    throw err
  }
  return data
}

export const api = {
  get: (path, opts) => request(path, { ...opts, method: 'GET' }),
  post: (path, body, opts) => request(path, { ...opts, method: 'POST', body }),
  put: (path, body, opts) => request(path, { ...opts, method: 'PUT', body }),
  patch: (path, body, opts) => request(path, { ...opts, method: 'PATCH', body }),
  del: (path, opts) => request(path, { ...opts, method: 'DELETE' }),
}
