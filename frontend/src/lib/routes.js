const rawBase = import.meta.env.BASE_URL || '/'

export const BASE_PATH =
  rawBase !== '/' ? rawBase.replace(/\/$/, '') : ''

export function withBase(path) {
  if (!path) return BASE_PATH || '/'
  return `${BASE_PATH}${path}`
}

export function currentPath() {
  const pathname = window.location.pathname || '/'
  if (BASE_PATH && pathname.startsWith(BASE_PATH)) {
    return pathname.slice(BASE_PATH.length) || '/'
  }
  return pathname
}
