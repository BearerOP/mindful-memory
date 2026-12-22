import { useState } from 'react';
import { motion } from 'framer-motion';
import { Brain, Mail, Loader2, ArrowLeft, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { useAuth } from '@/contexts/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { sileo } from 'sileo';
import { authApi } from '@/lib/api';
import { easeOut } from '@/lib/motion';

const containerVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.3,
      ease: easeOut,
      staggerChildren: 0.04,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.25, ease: easeOut } },
};

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<{ username?: string; password?: string }>({});
  const { signInWithGoogle, setToken } = useAuth();
  const navigate = useNavigate();

  const handleGoogleSignIn = async () => {
    try {
      setIsLoading(true);
      await signInWithGoogle();
    } catch (error) {
      sileo.error({ title: 'Sign in failed', description: 'Could not sign in with Google. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();

    // The same limits the server applies, checked here so the answer is immediate
    const username = email.trim();
    const found: typeof errors = {};
    if (!username) found.username = 'Enter your username or email.';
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
        sileo.success({ title: 'Account created!', description: 'You can now sign in with your credentials.' });
        setIsSignUp(false);
        setPassword('');
      } else {
        const response = await authApi.login(email.trim(), password);
        if (response.token && setToken(response.token)) {
          navigate('/brain');
        } else {
          throw new Error('The server did not return a valid sign in. Please try again.');
        }
      }
    } catch (error: any) {
      sileo.error({ title: 'Authentication failed', description: error.message || 'Please check your credentials and try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      className="min-h-screen bg-gradient-hero relative overflow-hidden flex items-center justify-center px-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25 }}
    >
      {/* <FloatingBubbles /> */}

      <motion.div
        className="w-full max-w-md z-10"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Back Button */}
        <motion.div variants={itemVariants} className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to home
          </Link>
        </motion.div>

        <Card className="glass-card border-0 shadow-glass">
          <CardHeader className="text-center pb-4">
            <motion.div
              variants={itemVariants}
              className="flex justify-center mb-4"
            >
              <div className="w-16 h-16 rounded-2xl bg-earth/30 flex items-center justify-center shadow-md">
                <img src="/logo.svg" className="w-10 h-10" alt="Logo" />
              </div>
            </motion.div>
            <motion.div variants={itemVariants}>
              <CardTitle className="text-2xl font-bold">{isSignUp ? 'Create your account' : 'Welcome back'}</CardTitle>
              <CardDescription className="text-base mt-2">
                {isSignUp ? 'Sign up to start your Second Brain' : 'Sign in to access your Second Brain'}
              </CardDescription>
            </motion.div>
          </CardHeader>

          <CardContent className="space-y-6">
            <>
              {/* Google Sign In */}
              <motion.div variants={itemVariants}>
                <Button
                  variant="outline"
                  className="w-full h-12 text-base rounded-xl glass hover:scale-[1.02] transition-transform"
                  onClick={handleGoogleSignIn}
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  ) : (
                    <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                      <path
                        fill="currentColor"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="currentColor"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                      />
                      <path
                        fill="currentColor"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                  )}
                  Continue with Google
                </Button>
              </motion.div>

              {/* Divider */}
              <motion.div
                variants={itemVariants}
                className="relative"
              >
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">
                    Or continue with email
                  </span>
                </div>
              </motion.div>

              {/* Email Form */}
              <motion.form
                variants={itemVariants}
                onSubmit={handleEmailAuth}
                className="space-y-4"
                noValidate
              >
                <div className="space-y-2 text-left">
                  <Label htmlFor="email">Username or Email</Label>
                  <Input
                    id="email"
                    type="text"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.username) setErrors((current) => ({ ...current, username: undefined }));
                    }}
                    className="h-12 rounded-xl"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    maxLength={100}
                    aria-invalid={!!errors.username}
                    aria-describedby={errors.username ? 'email-error' : undefined}
                    required
                  />
                  {errors.username && (
                    <p id="email-error" role="alert" className="text-sm text-destructive">{errors.username}</p>
                  )}
                </div>
                <div className="space-y-2 text-left">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password) setErrors((current) => ({ ...current, password: undefined }));
                    }}
                    className="h-12 rounded-xl"
                    autoComplete={isSignUp ? 'new-password' : 'current-password'}
                    maxLength={20}
                    aria-invalid={!!errors.password}
                    aria-describedby={errors.password ? 'password-error' : isSignUp ? 'password-hint' : undefined}
                    required
                  />
                  {errors.password ? (
                    <p id="password-error" role="alert" className="text-sm text-destructive">{errors.password}</p>
                  ) : isSignUp ? (
                    <p id="password-hint" className="text-sm text-muted-foreground">8 to 20 characters.</p>
                  ) : null}
                </div>
                <Button
                  type="submit"
                  className="w-full h-12 text-base rounded-xl bg-earth hover:bg-earth-dark text-white font-medium shadow-sm transition-all"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                  ) : (
                    <Mail className="w-5 h-5 mr-2" />
                  )}
                  {isSignUp ? 'Create Account' : 'Sign In'}
                </Button>
              </motion.form>

              <motion.div variants={itemVariants} className="text-center mt-4 text-sm">
                <button
                  type="button"
                  onClick={() => {
                    setIsSignUp(!isSignUp);
                    setErrors({});
                  }}
                  className="text-earth font-medium hover:text-earth-dark hover:underline"
                >
                  {isSignUp ? 'Already have an account? Sign in' : 'Need an account? Sign up'}
                </button>
              </motion.div>
            </>
          </CardContent>
        </Card>

        <motion.p
          variants={itemVariants}
          className="text-center text-sm text-muted-foreground mt-6"
        >
          By signing in, you agree to our Terms of Service and Privacy Policy
        </motion.p>
      </motion.div>
    </motion.div>
  );
}
