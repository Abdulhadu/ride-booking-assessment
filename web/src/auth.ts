export function getToken(): string | undefined {
  const devToken = import.meta.env.DEV ? import.meta.env.VITE_DEV_TOKEN : undefined;
  return localStorage.getItem("token") ?? devToken;
}

export function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}
