import axios from "axios";
import { API_BASE_URL } from "../config/env.js";

// The admin token lives in sessionStorage, NOT localStorage: it disappears when the browser tab
// is closed, so a forgotten admin session cannot be reopened later.
const TOKEN_KEY = "cm_admin_token";

export const tokenStore = {
  get() {
    try {
      return sessionStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token) {
    try {
      sessionStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* storage unavailable: the session simply will not survive a reload */
    }
  },
  clear() {
    try {
      sessionStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
  },
};

let onUnauthorized = null;
export function setUnauthorizedHandler(handler) {
  onUnauthorized = typeof handler === "function" ? handler : null;
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { Accept: "application/json" },
});

// In-memory copy so a request never races with sessionStorage.
let memoryToken = tokenStore.get();
export function setToken(token) {
  memoryToken = token || null;
  if (token) tokenStore.set(token);
  else tokenStore.clear();
}

api.interceptors.request.use((config) => {
  if (memoryToken) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${memoryToken}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || "";
    // An expired/invalid token anywhere except the login call itself ends the session.
    if (status === 401 && !url.includes("/auth/login")) {
      setToken(null);
      if (onUnauthorized) onUnauthorized();
    }
    return Promise.reject(error);
  }
);

export function errorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === "ERR_NETWORK") {
    return "Cannot reach the server. Check VITE_API_BASE_URL, that the backend is running, and CORS (ALLOWED_ORIGINS).";
  }
  if (error?.code === "ECONNABORTED") return "The server took too long to answer.";
  return fallback;
}

export default api;
