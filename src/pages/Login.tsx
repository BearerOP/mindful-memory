import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Loader2, ArrowLeft } from 'lucide-react';
import { TactileButton } from '@/components/craft/tactile-button';
import { playSound } from '@/components/ui/sound';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PasswordInput } from '@/components/ui/password-input';

import { useAuth } from '@/contexts/AuthContext';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { notify } from '@/lib/notify';
import { ApiError, authApi } from '@/lib/api';
import { readLastSignIn, rememberSignIn } from '@/lib/lastSignIn';
import { easeOut } from '@/lib/motion';
import { SignInAside } from '@/components/auth/SignInAside';

/**
 * A Google sign-in that matched an existing password account comes back here with proof of that
 * sign-in. Giving the account's password once connects the two. The email is read for display
 * only: the server checks the proof itself.
 */
function readConnect(search: string): { token: string; email: string } | null {
  const token = new URLSearchParams(search).get('connect');
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return typeof payload.email === 'string' ? { token, email: payload.email } : null;
  } catch {
    return null;
  }
}

function LastUsed() {
  return (
    <span className="pointer-events-none absolute -top-2 right-3 rounded-full border border-earth/30 bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-earth-dark shadow-sm">
      Last used
    </span>
  );
}

/**
 * Sign in and sign up, one page at two addresses (/login and /signup). The form has the left half and
 * the product at work has the right; below `lg` the form has the whole screen.
 *
 * Nothing on this page changes height: the Google button and the line under it and the links under the
 * button keep their room whether or not they have something to say, and a field's message goes at the
 * end of its label's line, where it needs no room of its own.
 * So changing mode, a failed check or the connect step never moves a field from under the pointer.
 */
export default function Login() {
  const location = useLocation();
  const isSignUp = location.pathname === '/signup';
  const [connect, setConnect] = useState(() => readConnect(location.search));
  const [googleNote, setGoogleNote] = useState<string | null>(() =>
    new URLSearchParams(location.search).get('google') === 'unverified'
      ? 'Google has not confirmed that email address, so it cannot be used to sign in.'
      : null,
  );
  // Read once: signing in on this page must not move the hint while it is on screen
  const [lastUsed] = useState(readLastSignIn);
  const [email, setEmail] = useState(() => connect?.email ?? '');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ username?: string; password?: string }>({});
  const { signInWithGoogle, setToken } = useAuth();
  const navigate = useNavigate();

  // What came in the address has been read. It has no business staying in the address bar or the history
  useEffect(() => {
    if (location.search) navigate(location.pathname, { replace: true });
  }, [location.search, location.pathname, navigate]);

  const leaveConnect = () => {
    setConnect(null);
    setPassword('');
    setErrors({});
  };

  const handleKeepSeparate = async () => {
    if (!connect) return;
    try {
      setIsLoading(true);
      const response = await authApi.googleSeparate(connect.token);
      if (!setToken(response.token)) throw new Error('The server did not return a valid sign in. Please try again.');
      rememberSignIn('google');
      playSound('success');
      navigate('/brain');
    } catch (error) {
      if (error instanceof ApiError && error.code === 'connect_expired') leaveConnect();
      notify.error({ title: 'Sign in failed', description: error instanceof Error ? error.message : 'Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      setIsLoading(true);
      await signInWithGoogle();
    } catch (error) {
      notify.error({ title: 'Sign in failed', description: 'Could not sign in with Google. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();

    // The same limits the server applies, checked here so the answer is immediate
    const username = email.trim();
    const found: typeof errors = {};
    if (!username) found.username = 'Enter one to continue.';
    else if (username.length < 3) found.username = 'Use at least 3 characters.';
    else if (username.length > 100) found.username = 'Use at most 100 characters.';
    if (!password) found.password = 'Enter your password.';
    else if (password.length < 8) found.password = 'Use at least 8 characters.';
    else if (password.length > 20) found.password = 'Use at most 20 characters.';
    setErrors(found);
    if (found.username || found.password) return;

    try {
      setIsLoading(true);
      if (isSignUp) {
        await authApi.register(email.trim(), password);
        notify.success({ title: 'Account created!', description: 'You can now sign in with your credentials.' });
        setPassword('');
        navigate('/login', { replace: true });
      } else {
        const response = await authApi.login(email.trim(), password, connect?.token);
        if (response.token && setToken(response.token)) {
          rememberSignIn(connect ? 'google' : 'email');
          // Being let in is heard once: with the message when there is one, alone when there is not
          if (response.connected) {
            notify.success({ title: 'Google connected', description: 'Google and your password now open the same account.' });
          } else {
            playSound('success');
          }
          navigate('/brain');
        } else {
          throw new Error('The server did not return a valid sign in. Please try again.');
        }
      }
    } catch (error: any) {
      if (error instanceof ApiError && error.code === 'google_account') {
        // Not a failure to announce: the answer is the button above the form
        setGoogleNote(error.message);
        return;
      }
      if (error instanceof ApiError && error.code === 'connect_expired') leaveConnect();
      notify.error({ title: 'Authentication failed', description: error.message || 'Please check your credentials and try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  const switchMode = () => {
    setErrors({});
    setGoogleNote(null);
    // The same page at its other address: what has been typed stays
    navigate(isSignUp ? '/login' : '/signup');
  };

  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-2">
      {/* One entrance for the whole form. Its parts do not arrive one by one: a form is used, not watched. */}
      <motion.main
        className="flex min-h-dvh flex-col px-6 py-6 sm:px-10"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: easeOut }}
      >
        <Link to="/" className="inline-flex h-8 w-fit items-center text-sm text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to home
        </Link>

        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-8">
          <img src="/logo.svg" width={40} height={40} className="mx-auto h-10 w-10" alt="" />
          <h1 className="mt-6 text-center font-serif-premium text-[32px] leading-10 text-[#4a3f35]">
            {connect ? 'Connect Google' : isSignUp ? 'Create your account' : 'Welcome back'}
          </h1>
          <p className="mt-2 h-6 text-center text-base leading-6 text-muted-foreground">
            {connect ? 'One step, then Google opens this account.' : isSignUp ? 'Sign up to start your Second Brain' : 'Sign in to access your Second Brain'}
          </p>

          {/* The same room in every mode: Google and the line under it, or what the connect step is asking for */}
          <div className="mt-8 h-[104px]">
            {connect ? (
              <p className="max-h-full overflow-hidden text-sm leading-5 text-muted-foreground">
                You already have an account for <span className="font-medium text-foreground [overflow-wrap:anywhere]">{connect.email}</span>.
                Enter its password once, and Google will open the same account from now on.
              </p>
            ) : (
              <>
                <div className="relative">
                  <TactileButton
                    variant="secondary"
                    className="h-12 w-full"
                    onClick={handleGoogleSignIn}
                    disabled={isLoading}
                    iconStart={isLoading ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <svg viewBox="0 0 24 24" aria-hidden>
                        <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                        <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                      </svg>
                    )}
                  >
                    Continue with Google
                  </TactileButton>
                  {!isSignUp && lastUsed === 'google' && <LastUsed />}
                </div>

                {/* One line of room under Google: the divider, or what the server said about this account */}
                <div className="mt-2 flex h-12 items-center">
                  {googleNote ? (
                    <p id="google-note" role="alert" className="line-clamp-2 text-left text-sm leading-5 text-earth-dark">{googleNote}</p>
                  ) : (
                    <div className="flex w-full items-center gap-3 text-xs uppercase text-muted-foreground">
                      <span className="h-px flex-1 bg-border" />
                      Or continue with email
                      <span className="h-px flex-1 bg-border" />
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          <form onSubmit={handleEmailAuth} className="mt-2" noValidate>
            <div className="text-left">
              <div className="flex h-5 items-center justify-between gap-3">
                <Label htmlFor="email" className="shrink-0">Username or Email</Label>
                {errors.username && (
                  <p id="email-error" role="alert" className="truncate text-[13px] leading-5 text-destructive">{errors.username}</p>
                )}
              </div>
              <Input
                id="email"
                type="text"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.username) setErrors((current) => ({ ...current, username: undefined }));
                  if (googleNote) setGoogleNote(null);
                }}
                // While connecting, the account is the one Google matched
                readOnly={!!connect}
                className={`mt-2 h-12 rounded-xl bg-white ${connect ? 'bg-muted/60 text-muted-foreground' : ''}`}
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={100}
                aria-invalid={!!errors.username}
                aria-describedby={errors.username ? 'email-error' : undefined}
                required
              />
            </div>
            <div className="mt-5 text-left">
              <div className="flex h-5 items-center justify-between gap-3">
                <Label htmlFor="password" className="shrink-0">Password</Label>
                {errors.password ? (
                  <p id="password-error" role="alert" className="truncate text-[13px] leading-5 text-destructive">{errors.password}</p>
                ) : isSignUp ? (
                  <p id="password-hint" className="truncate text-[13px] leading-5 text-muted-foreground">8 to 20 characters</p>
                ) : null}
              </div>
              <div className="mt-2">
                <PasswordInput
                  id="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((current) => ({ ...current, password: undefined }));
                  }}
                  className="h-12 rounded-xl bg-white"
                  autoComplete={isSignUp ? 'new-password' : 'current-password'}
                  autoFocus={!!connect}
                  maxLength={20}
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'password-error' : isSignUp ? 'password-hint' : undefined}
                  required
                />
              </div>
            </div>
            <div className="relative mt-6">
              <TactileButton
                type="submit"
                className="h-12 w-full"
                disabled={isLoading}
                iconStart={isLoading ? <Loader2 className="animate-spin" /> : <Mail />}
              >
                {connect ? 'Connect and sign in' : isSignUp ? 'Create Account' : 'Sign In'}
              </TactileButton>
              {!connect && !isSignUp && lastUsed === 'email' && <LastUsed />}
            </div>
          </form>

          <div className="mt-5 flex h-5 items-center text-sm leading-5">
            {connect ? (
              <div className="flex w-full items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={handleKeepSeparate}
                  disabled={isLoading}
                  className="truncate font-medium text-earth hover:text-earth-dark hover:underline disabled:opacity-50"
                >
                  Keep Google as a separate account
                </button>
                <button
                  type="button"
                  onClick={leaveConnect}
                  disabled={isLoading}
                  className="shrink-0 text-muted-foreground hover:text-foreground hover:underline disabled:opacity-50"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button type="button" onClick={switchMode} className="mx-auto font-medium text-earth hover:text-earth-dark hover:underline">
                {isSignUp ? 'Already have an account? Sign in' : 'Need an account? Sign up'}
              </button>
            )}
          </div>
        </div>

        <footer className="flex flex-col items-center gap-3 text-center">
          <span className="flex items-center gap-2 font-serif-premium text-lg leading-6 text-[#4a3f35]">
            <img src="/logo.svg" width={20} height={20} className="h-5 w-5" alt="" />
            Query
          </span>
          <p className="text-xs leading-4 text-muted-foreground">By signing in, you agree to our Terms of Service and Privacy Policy</p>
        </footer>
      </motion.main>

      <SignInAside className="sticky top-0 hidden h-dvh lg:block" />
    </div>
  );
}
