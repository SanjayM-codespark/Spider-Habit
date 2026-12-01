import api from '../lib/api'

export async function requestDeleteAccount(email, password) {
  const res = await api.post('/users/delete-account', { email, password })
  return res
}
