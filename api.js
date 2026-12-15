import * as SecureStore from 'expo-secure-store';

const API_URL =
  process.env.EXPO_PUBLIC_API_URL || 'http://192.168.0.103:5000/api';
const TOKEN_KEY = 'pos_auth_token';

let authToken = null;
let onAuthExpired = null;

export const setAuthExpiredHandler = (fn) => {
  onAuthExpired = fn;
};

export async function loadToken() {
  authToken = await SecureStore.getItemAsync(TOKEN_KEY);
  return authToken;
}

export async function saveToken(token) {
  authToken = token;
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function clearToken() {
  authToken = null;
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export async function apiRequest(endpoint, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);

  let response;

  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers,
      signal: controller.signal,
    });
  } catch (e) {
    throw new Error(
      e.name === 'AbortError'
        ? 'Server not responding. Check WiFi and IP address.'
        : 'Cannot reach server. Check WiFi and IP address.'
    );
  } finally {
    clearTimeout(timer);
  }

  const raw = await response.text();
  let data;

  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = { error: raw || `HTTP ${response.status}` };
  }

  if (response.status === 401 && endpoint !== '/login') {
    await clearToken();
    if (onAuthExpired) onAuthExpired();
  }

  if (!response.ok) {
    throw new Error(
      data.message || data.error || `Server error (${response.status})`
    );
  }

  return data;
}

export async function loginUser(username, password) {
  const data = await apiRequest('/login', {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  });

  if (!data.success || !data.user || !data.token) {
    throw new Error(data.message || 'Login failed');
  }

  if (String(data.user.role).toLowerCase() !== 'admin') {
    throw new Error('Admin account required. Cashier access is not allowed.');
  }

  await saveToken(data.token);
  return data.user;
}

export async function logoutUser() {
  await clearToken();
}

export function getSalesReport(from, to) {
  return apiRequest(`/reports/sales?from=${from}&to=${to}`);
}

export const apiGet = (path) => apiRequest(path);

export const apiPost = (path, body) =>
  apiRequest(path, {
    method: 'POST',
    body: JSON.stringify(body),
  });

export const apiPut = (path, body) =>
  apiRequest(path, {
    method: 'PUT',
    body: JSON.stringify(body),
  });

export const apiDelete = (path) =>
  apiRequest(path, { method: 'DELETE' });

export const getOrder = async (id) => {
  return apiRequest(`/orders/${id}`);
};
