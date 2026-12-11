import { Capacitor } from '@capacitor/core';

const PASSCODE_STORAGE_PREFIX = 'everafter_passcode_';
const GUEST_CODE_STORAGE_PREFIX = 'everafter_guest_code_';
const API_URL_STORAGE_KEY = 'everafter_api_base_url';

export function getDefaultNativeApiUrl() {
  return import.meta.env.VITE_API_BASE_URL || 'http://10.0.2.2:3001';
}

export function getApiBaseUrl() {
  if (!Capacitor.isNativePlatform()) {
    return import.meta.env.VITE_API_BASE_URL || '';
  }
  try {
    const saved = localStorage.getItem(API_URL_STORAGE_KEY);
    if (saved) return saved.replace(/\/+$/, '');
  } catch {
    // ignore storage errors
  }
  return getDefaultNativeApiUrl().replace(/\/+$/, '');
}

export function setApiBaseUrl(url) {
  const cleaned = String(url || '').trim().replace(/\/+$/, '');
  try {
    if (cleaned) {
      localStorage.setItem(API_URL_STORAGE_KEY, cleaned);
    } else {
      localStorage.removeItem(API_URL_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
  return getApiBaseUrl();
}

export function getShareBaseUrl() {
  const apiBase = getApiBaseUrl();
  if (apiBase) return apiBase;
  return window.location.origin;
}

export function getSavedPasscode(slug) {
  try {
    return localStorage.getItem(`${PASSCODE_STORAGE_PREFIX}${slug}`) || '';
  } catch {
    return '';
  }
}

export function savePasscode(slug, passcode) {
  try {
    if (passcode) {
      localStorage.setItem(`${PASSCODE_STORAGE_PREFIX}${slug}`, passcode);
    } else {
      localStorage.removeItem(`${PASSCODE_STORAGE_PREFIX}${slug}`);
    }
  } catch {
    // ignore storage failures
  }
}

export function getSavedGuestCode(slug) {
  try {
    return localStorage.getItem(`${GUEST_CODE_STORAGE_PREFIX}${slug}`) || '';
  } catch {
    return '';
  }
}

export function saveGuestCode(slug, guestCode) {
  try {
    if (guestCode) {
      localStorage.setItem(`${GUEST_CODE_STORAGE_PREFIX}${slug}`, guestCode.trim().toUpperCase());
    } else {
      localStorage.removeItem(`${GUEST_CODE_STORAGE_PREFIX}${slug}`);
    }
  } catch {
    // ignore storage failures
  }
}

const TRANSIENT_STATUSES = new Set([502, 503, 504]);

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function request(path, options = {}, attempt = 0) {
  const baseUrl = getApiBaseUrl();
  const url = `${baseUrl}${path}`;
  const isGet = !options.method || options.method.toUpperCase() === 'GET';

  let res;
  try {
    res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
  } catch {
    if (isGet && attempt < 2) {
      await sleep(2000 * (attempt + 1));
      return request(path, options, attempt + 1);
    }
    throw new Error('Could not reach the server. If it was asleep, please wait a few seconds and retry.');
  }

  if (isGet && TRANSIENT_STATUSES.has(res.status) && attempt < 2) {
    await sleep(2000 * (attempt + 1));
    return request(path, options, attempt + 1);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'Something went wrong.');
    err.status = res.status;
    throw err;
  }
  return data;
}

function guestHeaders(slug, guestCode) {
  const headers = {};
  const code = guestCode || getSavedGuestCode(slug);
  const passcode = getSavedPasscode(slug);
  if (code) headers['x-guest-code'] = code;
  if (passcode) headers['x-registry-passcode'] = passcode;
  return headers;
}

export const api = {
  listRegistries(query = '') {
    const qs = query ? `?q=${encodeURIComponent(query)}` : '';
    return request(`/api/registries${qs}`);
  },
  unlockByInviteCode(guestCode) {
    return request('/api/registries/unlock', {
      method: 'POST',
      body: JSON.stringify({ guest_code: guestCode }),
    });
  },
  createRegistry(payload) {
    return request('/api/registries', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  verifyGuestCode(slug, guestCode) {
    return request(`/api/registries/${encodeURIComponent(slug)}/guest-auth`, {
      method: 'POST',
      body: JSON.stringify({ guest_code: guestCode }),
    });
  },
  getRegistry(slug, guestCode) {
    return request(`/api/registries/${encodeURIComponent(slug)}`, {
      headers: guestHeaders(slug, guestCode),
    });
  },
  verifyPasscode(slug, passcode) {
    return request(`/api/registries/${encodeURIComponent(slug)}/auth`, {
      method: 'POST',
      body: JSON.stringify({ passcode }),
    });
  },
  getManageData(slug, passcode) {
    return request(`/api/registries/${encodeURIComponent(slug)}/manage`, {
      headers: { 'x-registry-passcode': passcode },
    });
  },
  updateRegistry(slug, passcode, payload) {
    return request(`/api/registries/${encodeURIComponent(slug)}`, {
      method: 'PATCH',
      headers: { 'x-registry-passcode': passcode },
      body: JSON.stringify(payload),
    });
  },
  createGift(slug, passcode, payload) {
    return request(`/api/registries/${encodeURIComponent(slug)}/gifts`, {
      method: 'POST',
      headers: { 'x-registry-passcode': passcode },
      body: JSON.stringify(payload),
    });
  },
  updateGift(slug, passcode, giftId, payload) {
    return request(`/api/registries/${encodeURIComponent(slug)}/gifts/${giftId}`, {
      method: 'PATCH',
      headers: { 'x-registry-passcode': passcode },
      body: JSON.stringify(payload),
    });
  },
  deleteGift(slug, passcode, giftId) {
    return request(`/api/registries/${encodeURIComponent(slug)}/gifts/${giftId}`, {
      method: 'DELETE',
      headers: { 'x-registry-passcode': passcode },
    });
  },
  claimGift(slug, giftId, payload, guestCode) {
    return request(`/api/registries/${encodeURIComponent(slug)}/gifts/${giftId}/claim`, {
      method: 'POST',
      headers: guestHeaders(slug, guestCode),
      body: JSON.stringify(payload),
    });
  },
  releaseClaim(slug, claimId, { passcode, claimCode, guestCode } = {}) {
    const headers = guestHeaders(slug, guestCode);
    if (passcode) headers['x-registry-passcode'] = passcode;
    const qs = claimCode ? `?claim_code=${encodeURIComponent(claimCode)}` : '';
    return request(`/api/registries/${encodeURIComponent(slug)}/claims/${claimId}${qs}`, {
      method: 'DELETE',
      headers,
    });
  },
};
