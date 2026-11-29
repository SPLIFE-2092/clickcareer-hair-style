import React, { useState, useEffect } from 'react';
import { Eye, EyeOff, Lock, Mail, User, Phone, CheckCircle2, AlertCircle } from 'lucide-react';

interface AuthFormsProps {
  returnTo?: string;
  defaultMode?: 'login' | 'register';
  onSuccess?: (customer: any) => void;
  allowGuest?: boolean;
  onContinueGuest?: () => void;
}

export default function AuthForms({
  returnTo = '/account',
  defaultMode = 'login',
  onSuccess,
  allowGuest = false,
  onContinueGuest
}: AuthFormsProps) {
  const [mode, setMode] = useState<'login' | 'register'>(defaultMode);
  const [showPassword, setShowPassword] = useState(false);

  // Form Fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  // Status
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [googleConfigured, setGoogleConfigured] = useState<boolean | null>(null);

  // Check Google OAuth status on mount
  useEffect(() => {
    fetch('/api/auth/google/status')
      .then(res => res.json())
      .then(data => setGoogleConfigured(Boolean(data.configured)))
      .catch(() => setGoogleConfigured(false));

    // Check URL params for error or notice
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlError = params.get('error');
      const urlNotice = params.get('notice');
      if (urlError) setError(decodeURIComponent(urlError));
      if (urlNotice) setNotice(decodeURIComponent(urlNotice));
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!email.trim() || !password) {
      return setError('Please enter both email and password.');
    }

    setLoading(true);
    try {
      const res = await fetch('/api/customer/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to sign in. Please verify your credentials.');
      }

      if (onSuccess) {
        onSuccess(data.customer);
      } else {
        window.location.href = returnTo;
      }
    } catch (err: any) {
      setError(err.message || 'Login failed. Please try again.');
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!name.trim()) return setError('Please enter your full name.');
    if (!email.trim()) return setError('Please enter a valid email address.');
    if (password.length < 8) return setError('Password must be at least 8 characters long.');

    setLoading(true);
    try {
      const res = await fetch('/api/customer/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim() || undefined
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Registration failed.');
      }

      if (onSuccess) {
        onSuccess(data.customer);
      } else {
        window.location.href = returnTo;
      }
    } catch (err: any) {
      setError(err.message || 'Registration failed. Please try again.');
      setLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    window.location.href = `/api/auth/google?return_to=${encodeURIComponent(returnTo)}`;
  };

  return (
    <div className="w-full max-w-md mx-auto bg-white rounded-3xl p-6 sm:p-8 border border-stone-200 shadow-xl space-y-6">
      {/* Header Tabs */}
      <div className="flex border-b border-stone-200">
        <button
          type="button"
          onClick={() => { setMode('login'); setError(null); }}
          className={`flex-1 pb-3 text-center text-sm font-bold tracking-wide transition border-b-2 ${
            mode === 'login'
              ? 'border-primary text-charcoal'
              : 'border-transparent text-stone-400 hover:text-stone-600'
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => { setMode('register'); setError(null); }}
          className={`flex-1 pb-3 text-center text-sm font-bold tracking-wide transition border-b-2 ${
            mode === 'register'
              ? 'border-primary text-charcoal'
              : 'border-transparent text-stone-400 hover:text-stone-600'
          }`}
        >
          Create Account
        </button>
      </div>

      {/* Messages */}
      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start space-x-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
          <span>{notice}</span>
        </div>
      )}

      {/* Google OAuth Section */}
      <div className="space-y-3">
        {googleConfigured === true ? (
          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="w-full py-3 px-4 bg-white hover:bg-stone-50 border border-stone-300 rounded-xl text-stone-700 font-semibold text-xs sm:text-sm flex items-center justify-center space-x-3 transition shadow-sm hover:shadow"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
            </svg>
            <span>Continue with Google</span>
          </button>
        ) : (
          <div className="p-3 bg-stone-50 border border-dashed border-stone-300 rounded-xl flex items-center justify-between text-xs text-stone-500">
            <div className="flex items-center space-x-2">
              <svg className="w-4 h-4 opacity-40" viewBox="0 0 24 24">
                <path fill="#888" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
              </svg>
              <span>Google Sign-In</span>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-100 px-2 py-0.5 rounded">Setup Pending</span>
          </div>
        )}

        <div className="relative flex items-center justify-center">
          <div className="border-t border-stone-200 w-full"></div>
          <span className="bg-white px-3 text-[11px] text-stone-400 uppercase font-bold tracking-wider absolute">
            or use email
          </span>
        </div>
      </div>

      {/* Main Email Form */}
      <form onSubmit={mode === 'login' ? handleLogin : handleRegister} className="space-y-4">
        {mode === 'register' && (
          <div>
            <label className="block text-xs font-semibold text-charcoal mb-1">Full Name</label>
            <div className="relative">
              <User className="w-4 h-4 text-stone-400 absolute left-3 top-3.5" />
              <input
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Shamim Khan"
                className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-charcoal mb-1">Email Address</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-stone-400 absolute left-3 top-3.5" />
            <input
              type="email"
              required
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition"
            />
          </div>
        </div>

        {mode === 'register' && (
          <div>
            <label className="block text-xs font-semibold text-charcoal mb-1">
              Mobile Number <span className="text-stone-400 font-normal">(WhatsApp confirmation)</span>
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-stone-400 absolute left-3 top-3.5" />
              <input
                type="tel"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                placeholder="9876543210"
                maxLength={10}
                className="w-full pl-9 pr-3 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-charcoal mb-1">Password</label>
          <div className="relative">
            <Lock className="w-4 h-4 text-stone-400 absolute left-3 top-3.5" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              minLength={8}
              className="w-full pl-9 pr-10 py-2.5 bg-stone-50 border border-stone-200 rounded-xl text-xs sm:text-sm text-charcoal focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-3 text-stone-400 hover:text-stone-600 focus:outline-none"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {mode === 'register' && (
            <p className="text-[11px] text-stone-400 mt-1">Minimum 8 characters with at least 1 letter and 1 number/symbol</p>
          )}
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 bg-primary hover:bg-primary-hover text-charcoal font-bold rounded-xl text-xs sm:text-sm shadow-md transition disabled:opacity-50"
        >
          {loading ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account & Continue'}
        </button>
      </form>

      {/* Guest Checkout Option */}
      {allowGuest && onContinueGuest && (
        <div className="pt-2 border-t border-stone-100 text-center">
          <button
            type="button"
            onClick={onContinueGuest}
            className="text-xs text-stone-500 hover:text-charcoal font-semibold underline"
          >
            Continue as Guest without creating an account &rarr;
          </button>
        </div>
      )}
    </div>
  );
}
