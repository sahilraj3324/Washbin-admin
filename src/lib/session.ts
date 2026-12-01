const TOKEN_KEY = 'washbin_admin_token';
const LEGACY_TOKEN_KEY = 'token';

export function readSessionToken(): string | null {
  const token = sessionStorage.getItem(TOKEN_KEY);

  if (token) return token;

  // One-time migration: stop leaving an admin credential in persistent
  // local storage while preserving the current signed-in session.
  const legacyToken = localStorage.getItem(LEGACY_TOKEN_KEY);
  if (legacyToken) {
    sessionStorage.setItem(TOKEN_KEY, legacyToken);
    localStorage.removeItem(LEGACY_TOKEN_KEY);
  }
  return legacyToken;
}

export function writeSessionToken(token: string): void {
  sessionStorage.setItem(TOKEN_KEY, token);
  localStorage.removeItem(LEGACY_TOKEN_KEY);
}

export function clearSessionToken(): void {
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(LEGACY_TOKEN_KEY);
}
