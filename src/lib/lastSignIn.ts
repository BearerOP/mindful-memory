export type SignInMethod = 'google' | 'email';

const KEY = 'query:last-sign-in';

/** How this browser last signed in. Kept after signing out: it is there to point at the right button next time. */
export function readLastSignIn(): SignInMethod | null {
  try {
    const value = localStorage.getItem(KEY);
    return value === 'google' || value === 'email' ? value : null;
  } catch {
    return null;
  }
}

export function rememberSignIn(method: SignInMethod) {
  try {
    localStorage.setItem(KEY, method);
  } catch {
    // Private windows can refuse storage. The hint is only a convenience
  }
}
