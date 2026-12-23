import { request } from './client';
import { apiCache } from './cache';

export function login(username, password) {
  return request('/api/auth/login', { method: 'POST', body: { username, password } });
}

export async function logout() {
  try {
    return await request('/api/auth/logout', { method: 'POST' });
  } finally {
    // Always wipe cached user/admin data on logout so the next user on this
    // device never sees stale responses within the TTL window.
    apiCache.clear({ silent: true });
  }
}

export function register(payload) {
  return request('/api/users/register', { method: 'POST', body: payload });
}

export function googleLogin(credential, expectedRole) {
  return request('/api/auth/google', {
    method: 'POST',
    body: expectedRole ? { credential, expectedRole } : { credential },
  });
}
