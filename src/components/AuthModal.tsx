import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  ShieldCheck,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import { CityMeta, MoodTag, PublicUser, ScoredPlace } from '../../shared/types';
import { CityThemeConfig } from '../themes/cityThemes';

interface Props {
  isOpen: boolean;
  user: PublicUser | null;
  cities: CityMeta[];
  savedPlaces: ScoredPlace[];
  theme: CityThemeConfig;
  initialMode?: 'signup' | 'login' | 'forgot' | 'reset';
  authToken?: string | null;
  onClose: () => void;
  onAuthSuccess: (token: string, user: PublicUser) => void;
  onUserUpdated: (user: PublicUser) => void;
  onLogout: () => void;
  onSelectSavedPlace: (place: ScoredPlace) => void;
  onOpenDashboard: () => void;
}

export const AuthModal: React.FC<Props> = ({
  isOpen,
  user,
  cities,
  savedPlaces,
  theme,
  initialMode = 'signup',
  authToken,
  onClose,
  onAuthSuccess,
  onUserUpdated,
  onLogout,
  onSelectSavedPlace,
  onOpenDashboard,
}) => {
  const [mode, setMode] = useState<'signup' | 'login' | 'forgot' | 'reset'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [homeCity, setHomeCity] = useState('jaipur');
  const [favoriteMood, setFavoriteMood] = useState<MoodTag | 'any'>('cozy');

  const [verifyCode, setVerifyCode] = useState('');
  const [previewVerifyCode, setPreviewVerifyCode] = useState<string | null>(null);
  const [resetToken, setResetToken] = useState('');
  const [previewResetToken, setPreviewResetToken] = useState<string | null>(null);

  const [googleEnabled, setGoogleEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError(null);
    setInfoMsg(null);
  }, [initialMode, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    fetch('/api/auth/config')
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg: { googleOAuthEnabled?: boolean } | null) => {
        if (cfg) setGoogleEnabled(Boolean(cfg.googleOAuthEnabled));
      })
      .catch(() => {});
  }, [isOpen]);

  if (!isOpen) return null;

  const passwordStrengthOk =
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setLoading(true);
    try {
      if (mode === 'signup') {
        if (password !== confirmPassword) {
          setError('Password and confirm password do not match.');
          return;
        }
        const res = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name,
            email,
            password,
            confirmPassword,
            homeCity,
            favoriteMood,
          }),
        });
        const data = (await res.json()) as {
          token?: string;
          user?: PublicUser;
          verificationPreviewCode?: string;
          error?: string;
        };
        if (!res.ok || !data.token || !data.user) {
          setError(data.error || 'Could not create account.');
          return;
        }
        if (data.verificationPreviewCode) {
          setPreviewVerifyCode(data.verificationPreviewCode);
        }
        onAuthSuccess(data.token, data.user);
        setPassword('');
        setConfirmPassword('');
        setInfoMsg('Account created! Enter the verification code below to mark your email verified.');
        return;
      }

      if (mode === 'login') {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = (await res.json()) as {
          token?: string;
          user?: PublicUser;
          error?: string;
        };
        if (!res.ok || !data.token || !data.user) {
          setError(data.error || 'Invalid credentials.');
          return;
        }
        onAuthSuccess(data.token, data.user);
        setPassword('');
        onClose();
        return;
      }

      if (mode === 'forgot') {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          message?: string;
          resetTokenPreview?: string;
          error?: string;
        };
        if (!res.ok) {
          setError(data.error || 'Could not request password reset.');
          return;
        }
        setInfoMsg(data.message || 'Reset token prepared.');
        if (data.resetTokenPreview) {
          setPreviewResetToken(data.resetTokenPreview);
          setResetToken(data.resetTokenPreview);
        }
        setMode('reset');
        return;
      }

      if (mode === 'reset') {
        if (password !== confirmPassword) {
          setError('New password and confirm password do not match.');
          return;
        }
        const res = await fetch('/api/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token: resetToken,
            newPassword: password,
            confirmPassword,
          }),
        });
        const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
        if (!res.ok) {
          setError(data.error || 'Password reset failed.');
          return;
        }
        setInfoMsg(data.message || 'Password updated! Sign in now.');
        setPassword('');
        setConfirmPassword('');
        setMode('login');
      }
    } catch {
      setError('Could not reach server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/verify-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ code: verifyCode }),
      });
      const data = (await res.json()) as { verified?: boolean; user?: PublicUser; error?: string };
      if (!res.ok || !data.user) {
        setError(data.error || 'Verification failed.');
        return;
      }
      onUserUpdated(data.user);
      setPreviewVerifyCode(null);
      setVerifyCode('');
      setInfoMsg('Email verified!');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0B1020]/65 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={user ? 'Your Whereto Account' : 'Whereto Account'}
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[var(--wt-radius-panel)] border p-6 shadow-2xl space-y-5 ${theme.surfaceElevated} ${theme.border} ${theme.textPrimary}`}
      >
        <div className="flex items-start justify-between">
          <div>
            <div className="text-xs font-mono-tech uppercase tracking-wider text-[var(--wt-accent-text)] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              {user ? 'Whereto Account' : 'WhereTo 2.0 Identity'}
            </div>
            <h2 className="font-editorial text-3xl mt-1">
              {user
                ? `Hey, ${user.name}`
                : mode === 'signup'
                  ? 'Create your account'
                  : mode === 'login'
                    ? 'Welcome back'
                    : mode === 'forgot'
                      ? 'Recover password'
                      : 'Set a new password'}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close account modal"
            onClick={onClose}
            className={`w-9 h-9 rounded-full border flex items-center justify-center ${theme.border} cursor-pointer`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/12 border border-rose-500/35 text-xs text-rose-500 font-semibold">
            {error}
          </div>
        )}
        {infoMsg && (
          <div className="p-3 rounded-xl bg-emerald-500/12 border border-emerald-500/35 text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
            {infoMsg}
          </div>
        )}

        {user ? (
          <div className="space-y-5">
            <div className={`p-4 rounded-2xl border space-y-2 text-sm ${theme.border} ${theme.surface}`}>
              <div className="flex items-center justify-between gap-2 font-semibold">
                <span className="flex items-center gap-2 truncate">
                  <Mail className="w-4 h-4 text-[#E05A47] shrink-0" />
                  <span className="truncate">{user.email}</span>
                </span>
                {user.emailVerified ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 text-[11px] font-bold">
                    <CheckCircle2 className="w-3 h-3" /> Verified
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-600 text-[11px] font-bold">
                    Unverified
                  </span>
                )}
              </div>
              <div className={`text-xs flex flex-wrap items-center gap-2 ${theme.textMuted}`}>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> Home: <strong className={theme.textPrimary}>{user.homeCity}</strong>
                </span>
                <span>·</span>
                <span>Distance: <strong className={theme.textPrimary}>{user.preferences?.preferredDistanceKm ?? 15} km</strong></span>
              </div>
            </div>

            {!user.emailVerified && (
              <form onSubmit={handleVerifyEmail} className={`p-4 rounded-2xl border space-y-2.5 ${theme.border} ${theme.surface}`}>
                <div className="text-xs font-bold flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#E05A47]" />
                  Verify your email address
                </div>
                {previewVerifyCode && (
                  <div className="text-[11px] font-mono-tech p-2 rounded-lg bg-amber-500/10 border border-amber-500/30">
                    No SMTP configured on server. Use verification code: <strong>{previewVerifyCode}</strong>
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value)}
                    placeholder="6-digit code"
                    className={`flex-1 px-3 py-2 rounded-xl border text-xs bg-transparent ${theme.border}`}
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="px-3.5 py-2 rounded-xl bg-[#E05A47] text-white text-xs font-bold cursor-pointer"
                  >
                    Verify
                  </button>
                </div>
              </form>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDashboard();
              }}
              className="w-full py-2.5 rounded-full bg-[#0B1020] text-[#FAF5ED] font-semibold text-sm cursor-pointer"
            >
              Open Full Personal Dashboard & Memory Map
            </button>

            <div className="space-y-2">
              <div className="text-xs font-mono-tech uppercase tracking-wider font-semibold flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5 text-[#E05A47]" />
                Saved Places ({savedPlaces.length})
              </div>
              {savedPlaces.length === 0 ? (
                <p className={`text-xs p-3.5 rounded-2xl border border-dashed ${theme.border} ${theme.textMuted}`}>
                  No saved spots yet. Open any place card and tap “Save Place”.
                </p>
              ) : (
                <div className="space-y-2 max-h-44 overflow-y-auto">
                  {savedPlaces.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        onSelectSavedPlace(p);
                        onClose();
                      }}
                      className={`w-full text-left p-3 rounded-xl border flex items-center justify-between gap-2 cursor-pointer hover:border-[#E05A47] transition ${theme.border} ${theme.surface}`}
                    >
                      <div>
                        <div className="text-sm font-bold">{p.name}</div>
                        <div className={`text-xs ${theme.textMuted}`}>
                          {p.city} · {p.neighborhood}
                        </div>
                      </div>
                      <span className="text-xs font-mono-tech font-bold text-[#E05A47]">
                        {p.rating.toFixed(1)}★
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
              }}
              className={`w-full py-2.5 rounded-full border font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer ${theme.border}`}
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {(mode === 'signup' || mode === 'login') && (
              <div className={`grid grid-cols-2 p-1 rounded-full border ${theme.border} ${theme.surface}`}>
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError(null);
                  }}
                  className={`py-1.5 rounded-full text-xs font-bold cursor-pointer transition ${
                    mode === 'signup' ? 'bg-[#E05A47] text-white' : theme.textMuted
                  }`}
                >
                  Sign Up
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`py-1.5 rounded-full text-xs font-bold cursor-pointer transition ${
                    mode === 'login' ? 'bg-[#E05A47] text-white' : theme.textMuted
                  }`}
                >
                  Sign In
                </button>
              </div>
            )}

            {mode === 'signup' && (
              <div className="space-y-1">
                <label className="text-xs font-semibold">Full Name</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Tanishka Pundhir"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
                />
              </div>
            )}

            {(mode === 'signup' || mode === 'login' || mode === 'forgot') && (
              <div className="space-y-1">
                <label className="text-xs font-semibold">Email Address</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
                />
              </div>
            )}

            {mode === 'reset' && (
              <div className="space-y-1">
                <label className="text-xs font-semibold">Reset Token</label>
                {previewResetToken && (
                  <p className="text-[11px] font-mono-tech text-amber-600">
                    Token prefilled for local test mode.
                  </p>
                )}
                <input
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="Paste reset token"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
                />
              </div>
            )}

            {(mode === 'signup' || mode === 'login' || mode === 'reset') && (
              <div className="space-y-1">
                <label className="text-xs font-semibold">
                  {mode === 'reset' ? 'New Password' : 'Password'}
                </label>
                <input
                  required
                  type="password"
                  minLength={mode === 'login' ? 6 : 8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'login' ? 'Enter password' : '8+ chars, upper + lower + number'}
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
                />
                {(mode === 'signup' || mode === 'reset') && password.length > 0 && (
                  <div className={`text-[11px] font-semibold ${passwordStrengthOk ? 'text-emerald-600' : 'text-amber-600'}`}>
                    {passwordStrengthOk
                      ? 'Strong password ready.'
                      : 'Need 8+ chars with uppercase, lowercase, and 1 number.'}
                  </div>
                )}
              </div>
            )}

            {(mode === 'signup' || mode === 'reset') && (
              <div className="space-y-1">
                <label className="text-xs font-semibold">Confirm Password</label>
                <input
                  required
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-sm bg-transparent ${theme.border}`}
                />
              </div>
            )}

            {mode === 'signup' && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Home City</label>
                  <select
                    value={homeCity}
                    onChange={(e) => setHomeCity(e.target.value)}
                    className={`w-full px-3 py-2.5 rounded-xl border text-xs bg-transparent ${theme.border}`}
                  >
                    {cities.slice(0, 40).map((c) => (
                      <option key={c.slug} value={c.slug} className="text-slate-900">
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Favorite Vibe</label>
                  <select
                    value={favoriteMood}
                    onChange={(e) => setFavoriteMood(e.target.value as MoodTag | 'any')}
                    className={`w-full px-3 py-2.5 rounded-xl border text-xs bg-transparent ${theme.border}`}
                  >
                    <option value="cozy" className="text-slate-900">Cozy</option>
                    <option value="main-character" className="text-slate-900">Main Character</option>
                    <option value="romantic" className="text-slate-900">Romantic</option>
                    <option value="deep-work" className="text-slate-900">Deep Work</option>
                    <option value="artsy" className="text-slate-900">Artsy</option>
                    <option value="chill-social" className="text-slate-900">Social</option>
                    <option value="late-night" className="text-slate-900">Late Night</option>
                    <option value="thrill" className="text-slate-900">Spontaneous</option>
                  </select>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-full bg-[#E05A47] hover:bg-[#c94836] text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-60"
            >
              {mode === 'forgot' || mode === 'reset' ? (
                <KeyRound className="w-4 h-4" />
              ) : (
                <UserPlus className="w-4 h-4" />
              )}
              {loading
                ? 'Please wait...'
                : mode === 'signup'
                  ? 'Create Whereto Account'
                  : mode === 'login'
                    ? 'Sign In'
                    : mode === 'forgot'
                      ? 'Send Reset Token'
                      : 'Reset Password'}
            </button>

            {mode === 'login' && (
              <button
                type="button"
                onClick={() => {
                  setMode('forgot');
                  setError(null);
                  setInfoMsg(null);
                }}
                className="w-full text-center text-xs font-semibold text-[var(--wt-accent-text)] underline underline-offset-4 cursor-pointer"
              >
                Forgot password?
              </button>
            )}

            {(mode === 'forgot' || mode === 'reset') && (
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className="w-full text-center text-xs font-semibold underline underline-offset-4 cursor-pointer"
              >
                Back to Sign In
              </button>
            )}

            <div className={`pt-3 border-t text-xs text-center ${theme.border} ${theme.textMuted}`}>
              {googleEnabled
                ? 'Google OAuth configured for single-click sign-in.'
                : 'Google OAuth requires GOOGLE_CLIENT_ID in environment variables (Guest Mode stays available anytime).'}
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
