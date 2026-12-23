import { useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, MailCheck } from 'lucide-react';
import { SignatureLogo } from './SignatureLogo';
import { SetupNotice } from './SetupNotice';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useToast } from './Toast';
import type { LegalView } from './LegalPages';

export type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

interface AuthPagesProps {
  mode: AuthMode;
  onModeChange: (mode: AuthMode) => void;
  onBackHome: () => void;
  onOpenLegal: (view: LegalView) => void;
  onSuccessLogin?: () => void;
}

export function AuthPages({
  mode,
  onModeChange,
  onBackHome,
  onOpenLegal,
  onSuccessLogin,
}: AuthPagesProps) {
  const { notify } = useToast();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const resetMessages = () => {
    setErrorMsg('');
    setInfoMsg('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    resetMessages();

    if (!isSupabaseConfigured || !supabase) {
      setErrorMsg(
        'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to activate real authentication.'
      );
      return;
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        if (!fullName.trim()) throw new Error('Please enter your full name.');
        if (!email.trim()) throw new Error('Please enter a valid email address.');
        if (password.length < 8) throw new Error('Password must be at least 8 characters long.');
        if (password !== confirmPassword) throw new Error('Passwords do not match.');
        if (!acceptedTerms) throw new Error('Please accept the Terms of Service and Privacy Policy.');

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: {
              full_name: fullName.trim(),
              display_name: fullName.trim().split(' ')[0] || fullName.trim(),
            },
          },
        });
        if (error) throw error;

        if (data.session) {
          notify('success', 'Account created. Welcome to The S Buildbook.');
          onSuccessLogin?.();
        } else {
          setInfoMsg(
            'Registration succeeded. Check your email inbox and click the verification link before signing in.'
          );
          notify('success', 'Verification email sent.');
        }
      } else if (mode === 'login') {
        if (!email.trim() || !password) throw new Error('Enter your email and password.');
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        notify('success', 'Signed in successfully.');
        onSuccessLogin?.();
      } else if (mode === 'forgot') {
        if (!email.trim()) throw new Error('Enter your registered email address.');
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/?mode=reset`,
        });
        if (error) throw error;
        setInfoMsg('If an account exists for that email, a password reset link has been sent.');
      } else if (mode === 'reset') {
        if (password.length < 8) throw new Error('New password must be at least 8 characters long.');
        if (password !== confirmPassword) throw new Error('Passwords do not match.');
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        notify('success', 'Password updated. You can now access your workspace.');
        onModeChange('login');
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Authentication request failed.');
    } finally {
      setLoading(false);
    }
  };

  const titleMap: Record<AuthMode, string> = {
    login: 'Sign in to your Buildbook',
    register: 'Create your private account',
    forgot: 'Reset your password',
    reset: 'Choose a new password',
  };

  const subtitleMap: Record<AuthMode, string> = {
    login: 'Access your private worksheets, daily tracker, projects, and analytics.',
    register: 'Every member receives an isolated workspace starting completely blank.',
    forgot: 'We will send a secure password recovery link to your registered email.',
    reset: 'Enter and confirm your new account password below.',
  };

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#F5F3ED] flex flex-col">
      <header className="px-6 py-5 border-b hairline-gold flex items-center justify-between">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm text-[#A5A5A5] hover:text-[#F5F3ED] transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to home
        </button>
        <SignatureLogo size={28} showWordmark />
        <div className="w-24 hidden sm:block" />
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-lg space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-4xl font-medium text-[#F5F3ED]">{titleMap[mode]}</h1>
            <p className="text-sm text-[#A5A5A5]">{subtitleMap[mode]}</p>
          </div>

          <SetupNotice compact onOpenSetupGuide={() => onOpenLegal('setup')} />

          <div className="bg-[#151515] border hairline-gold p-7 sm:p-8">
            {infoMsg ? (
              <div className="text-center py-6 space-y-4">
                <MailCheck className="w-10 h-10 text-[#D4AF37] mx-auto" />
                <p className="text-sm leading-relaxed text-[#F5F3ED]">{infoMsg}</p>
                <button
                  type="button"
                  onClick={() => {
                    resetMessages();
                    onModeChange('login');
                  }}
                  className="px-6 py-2.5 text-sm font-medium bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] transition-colors"
                >
                  Return to Sign In
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {mode === 'register' && (
                  <label className="block space-y-1.5">
                    <span className="text-xs text-[#A5A5A5]">Full name</span>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      autoComplete="name"
                      className="w-full bg-[#0B0B0B] border border-[#2D2D2D] focus:border-[#D4AF37] px-3.5 py-2.5 text-sm text-[#F5F3ED] outline-none transition-colors"
                    />
                  </label>
                )}

                {mode !== 'reset' && (
                  <label className="block space-y-1.5">
                    <span className="text-xs text-[#A5A5A5]">Email address</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      className="w-full bg-[#0B0B0B] border border-[#2D2D2D] focus:border-[#D4AF37] px-3.5 py-2.5 text-sm text-[#F5F3ED] outline-none transition-colors"
                    />
                  </label>
                )}

                {(mode === 'login' || mode === 'register' || mode === 'reset') && (
                  <label className="block space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[#A5A5A5]">
                        {mode === 'reset' ? 'New password' : 'Password'}
                      </span>
                      {mode === 'login' && (
                        <button
                          type="button"
                          onClick={() => {
                            resetMessages();
                            onModeChange('forgot');
                          }}
                          className="text-xs text-[#D4AF37] hover:text-[#F0D98A] transition-colors"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={mode === 'login' ? 'Enter password' : 'Minimum 8 characters'}
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        className="w-full bg-[#0B0B0B] border border-[#2D2D2D] focus:border-[#D4AF37] px-3.5 py-2.5 pr-10 text-sm text-[#F5F3ED] outline-none transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A5A5A5] hover:text-[#F5F3ED]"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </label>
                )}

                {(mode === 'register' || mode === 'reset') && (
                  <label className="block space-y-1.5">
                    <span className="text-xs text-[#A5A5A5]">Confirm password</span>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      autoComplete="new-password"
                      className="w-full bg-[#0B0B0B] border border-[#2D2D2D] focus:border-[#D4AF37] px-3.5 py-2.5 text-sm text-[#F5F3ED] outline-none transition-colors"
                    />
                  </label>
                )}

                {mode === 'register' && (
                  <label className="flex items-start gap-2.5 text-xs text-[#A5A5A5] leading-relaxed pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-0.5 accent-[#D4AF37]"
                    />
                    <span>
                      I agree to the{' '}
                      <button
                        type="button"
                        onClick={() => onOpenLegal('terms')}
                        className="text-[#D4AF37] hover:underline"
                      >
                        Terms of Service
                      </button>{' '}
                      and{' '}
                      <button
                        type="button"
                        onClick={() => onOpenLegal('privacy')}
                        className="text-[#D4AF37] hover:underline"
                      >
                        Privacy Policy
                      </button>
                      .
                    </span>
                  </label>
                )}

                {errorMsg && (
                  <div className="border border-[#DC2626]/50 bg-[#DC2626]/10 px-3.5 py-2.5 text-xs text-[#FCA5A5]">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || !isSupabaseConfigured}
                  className="w-full py-3 text-sm font-semibold bg-[#D4AF37] text-[#0B0B0B] hover:bg-[#F0D98A] transition-colors disabled:opacity-45 disabled:cursor-not-allowed mt-2"
                >
                  {loading
                    ? 'Please wait…'
                    : mode === 'login'
                    ? 'Sign In'
                    : mode === 'register'
                    ? 'Create Account'
                    : mode === 'forgot'
                    ? 'Send Reset Link'
                    : 'Update Password'}
                </button>

                <div className="pt-4 border-t border-[#242424] text-center text-xs text-[#A5A5A5]">
                  {mode === 'login' ? (
                    <>
                      New to The S Buildbook?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          resetMessages();
                          onModeChange('register');
                        }}
                        className="text-[#D4AF37] hover:text-[#F0D98A] font-medium"
                      >
                        Create an account
                      </button>
                    </>
                  ) : (
                    <>
                      Already registered?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          resetMessages();
                          onModeChange('login');
                        }}
                        className="text-[#D4AF37] hover:text-[#F0D98A] font-medium"
                      >
                        Sign in
                      </button>
                    </>
                  )}
                </div>
              </form>
            )}
          </div>

          <p className="text-center text-xs text-[#A5A5A5]">
            Administrator access is never offered through public registration.
          </p>
        </div>
      </main>
    </div>
  );
}
