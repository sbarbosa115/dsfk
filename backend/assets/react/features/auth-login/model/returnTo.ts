const KEY = 'login.returnTo';

/**
 * Where the person was going when the sign-in stopped them. The link opens in another tab, so it waits in
 * localStorage; on another device they just land on their home page.
 */
export function rememberReturnTo(path: string): void {
  try {
    localStorage.setItem(KEY, path);
  } catch {
    // Storage may be blocked: they land on their home page.
  }
}

/** The remembered path, only if it is one of this app; otherwise home. */
export function returnTo(): string {
  try {
    const path = localStorage.getItem(KEY);

    return path && /^\/(?![/\\])/.test(path) ? path : '/';
  } catch {
    return '/';
  }
}

export function forgetReturnTo(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was remembered either.
  }
}
