const configuredApiBase = import.meta.env.VITE_API_BASE_URL || "";

export function apiUrl(path) {
  return `${configuredApiBase.replace(/\/$/, "")}${path}`;
}

export function apiFetch(path, options = {}) {
  return fetch(apiUrl(path), {
    credentials: "include",
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers
    }
  });
}
