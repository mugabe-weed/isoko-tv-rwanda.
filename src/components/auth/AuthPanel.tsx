import { useState } from 'react';
import { AlertCircle, KeyRound, ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { BrandLogo } from '../ui/BrandLogo';

interface AuthPanelProps {
  mode?: 'admin' | 'community';
  title?: string;
  subtitle?: string;
}

export function AuthPanel({ mode = 'community', title, subtitle }: AuthPanelProps) {
  const { needsBootstrap, storageMode, login, register, bootstrapAdmin } = useAuth();
  const { t } = useLanguage();

  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [location, setLocation] = useState('Kigali, Rwanda');
  const [password, setPassword] = useState('');
  const [bootstrapToken, setBootstrapToken] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (needsBootstrap && mode === 'admin') {
        await bootstrapAdmin({
          email,
          fullName,
          location,
          password,
          bootstrapToken: bootstrapToken.trim() || undefined,
        });
      } else if (tab === 'register' && mode === 'community') {
        await register({ email, fullName, location, password });
      } else {
        await login(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t.auth.authFailed);
    } finally {
      setSubmitting(false);
    }
  };

  const isBootstrapFlow = needsBootstrap && mode === 'admin';

  return (
    <div className="bg-[#FFFFFF] border border-[#171717]/12 rounded-sm p-6 sm:p-8 space-y-5">
      <div className="space-y-3">
        <BrandLogo tone="dark" size="md" />
        <div className="inline-flex items-center gap-2 editorial-kicker text-[#8C6A2B]">
          {isBootstrapFlow ? (
            <ShieldCheck className="w-4 h-4" />
          ) : (
            <KeyRound className="w-4 h-4" />
          )}
          <span>
            {isBootstrapFlow
              ? t.auth.bootstrapBadge
              : storageMode === 'mysql'
                ? t.auth.mysqlActiveBadge
                : t.auth.previewAuthBadge}
          </span>
        </div>
        <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#171717]">
          {title ||
            (isBootstrapFlow
              ? t.auth.bootstrapTitle
              : tab === 'register'
                ? t.auth.registerTitle
                : t.auth.loginTitle)}
        </h2>
        <p className="text-xs sm:text-sm text-[#292929] leading-relaxed">
          {subtitle ||
            (isBootstrapFlow
              ? t.auth.bootstrapSubtitle
              : tab === 'register'
                ? t.auth.registerSubtitle
                : t.auth.loginSubtitle)}
        </p>
      </div>

      {!isBootstrapFlow && mode === 'community' && (
        <div className="flex items-center gap-1 bg-[#F5F3EF] border border-[#171717]/12 rounded-sm p-1 w-fit">
          <button
            type="button"
            onClick={() => {
              setTab('login');
              setError(null);
            }}
            className={`px-3.5 py-1.5 rounded-sm text-xs font-medium cursor-pointer transition-colors ${
              tab === 'login' ? 'bg-[#171717] text-[#F5F3EF]' : 'text-[#292929] hover:text-[#171717]'
            }`}
          >
            {t.auth.signInBtn}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('register');
              setError(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-sm text-xs font-medium cursor-pointer transition-colors ${
              tab === 'register' ? 'bg-[#171717] text-[#F5F3EF]' : 'text-[#292929] hover:text-[#171717]'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>{t.auth.createAccountBtn}</span>
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {(isBootstrapFlow || (mode === 'community' && tab === 'register')) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#292929] mb-1">
                {t.auth.fullNameLabel}
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Jean Claude Habimana"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#292929] mb-1">
                {t.auth.locationLabel}
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Kigali, Rwanda"
                className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-[#292929] mb-1">
            {t.auth.emailLabel}
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#292929] mb-1">
            {t.auth.passwordLabel}
          </label>
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full min-h-[42px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]"
          />
        </div>

        {isBootstrapFlow && (
          <div>
            <label className="block text-xs font-medium text-[#525252] mb-1">
              {t.auth.bootstrapTokenOptional}
            </label>
            <input
              type="password"
              value={bootstrapToken}
              onChange={(e) => setBootstrapToken(e.target.value)}
              placeholder={t.auth.bootstrapTokenPlaceholder}
              className="w-full min-h-[40px] px-3.5 py-2 rounded-sm bg-[#F5F3EF] border border-[#171717]/20 text-sm text-[#171717] placeholder-[#737373] focus:outline-none focus:border-[#B08B45]"
            />
          </div>
        )}

        {error && (
          <p className="flex items-center gap-2 text-xs text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full min-h-[44px] px-5 py-2.5 rounded-sm bg-[#171717] hover:bg-[#292929] disabled:opacity-60 text-[#F5F3EF] text-sm font-semibold transition-colors cursor-pointer"
        >
          {submitting
            ? t.common.loading
            : isBootstrapFlow
              ? t.auth.bootstrapSubmitBtn
              : tab === 'register' && mode === 'community'
                ? t.auth.createAccountBtn
                : t.auth.signInBtn}
        </button>
      </form>
    </div>
  );
}
