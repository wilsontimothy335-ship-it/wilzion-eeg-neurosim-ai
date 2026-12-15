// Browser helper for the Neon-backed session store (see api/neon-sessions.js).
import { getAccessToken } from "@base44/sdk";

async function call(method, query = "", body) {
  const res = await fetch(`/api/neon-sessions${query}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getAccessToken()}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed (${res.status})`);
  }
  return res.json();
}

export const neonSessions = {
  list: ({ all = false, order = "asc" } = {}) =>
    call("GET", `?order=${order}${all ? "&scope=all" : ""}`),
  create: (row) => call("POST", "", row),
  remove: (id) => call("DELETE", `?id=${encodeURIComponent(id)}`),
  removeAll: () => call("DELETE", "?all=1"),
};
