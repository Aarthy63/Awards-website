const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "";
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

const API_BASE = SUPABASE_URL ? `${SUPABASE_URL}/functions/v1/api` : "/api";

export async function api(path, options = {}) {
  const token = localStorage.getItem("ocai-token");
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(SUPABASE_ANON_KEY ? { Apikey: SUPABASE_ANON_KEY } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers
    }
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(result.message || "Request failed.");
    error.status = response.status;
    error.details = result.errors;
    throw error;
  }
  return result.data;
}
