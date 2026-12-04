import { useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useContentStore } from '../../contexts/ContentStoreContext';
import { useLanguage } from '../../contexts/LanguageContext';
import { trackAnalyticsEvent } from '../../services/analyticsService';

interface NewsletterFormProps {
  source: 'homepage' | 'footer';
  tone?: 'light' | 'dark';
}

export function NewsletterForm({ source, tone = 'light' }: NewsletterFormProps) {
  const { addNewsletterSubscriber, unsubscribeNewsletter } = useContentStore();
  const { language, t } = useLanguage();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'success' | 'duplicate' | 'unsubscribed' | 'error'>('idle');
  const [message, setMessage] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    if (!valid) {
      setStatus('error');
      setMessage(t.newsletter.errorMsg);
      return;
    }

    setSubmitting(true);
    try {
      const res = await addNewsletterSubscriber(email.trim(), language, source);
      void trackAnalyticsEvent({
        eventType: 'newsletter_subscribe',
        path: window.location.pathname,
      });
      if (res.duplicate) {
        setStatus('duplicate');
        setMessage(t.fullstack.newsletterDuplicate);
      } else {
        setStatus('success');
        setMessage(
          res.storageMode === 'mysql'
            ? t.fullstack.newsletterSavedMysql
            : t.fullstack.newsletterSavedPreview
        );
        setEmail('');
      }
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof Error ? err.message : t.newsletter.errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnsubscribe = async () => {
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      await unsubscribeNewsletter(email.trim());
      setStatus('unsubscribed');
      setMessage(t.fullstack.unsubscribeSuccess);
      setEmail('');
    } catch (err) {
      setStatus('error');
      setMessage(err instanceof Error ? err.message : t.newsletter.errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  const isDark = tone === 'dark';

  return (
    <div className="space-y-2.5">
      <form onSubmit={handleSubmit} noValidate className="flex flex-col sm:flex-row gap-2.5">
        <label htmlFor={`newsletter-${source}`} className="sr-only">
          {t.newsletter.emailPlaceholder}
        </label>
        <input
          id={`newsletter-${source}`}
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (status !== 'idle') setStatus('idle');
          }}
          placeholder={t.newsletter.emailPlaceholder}
          className={`flex-1 min-h-[44px] px-4 py-2.5 rounded-sm border text-sm focus:outline-none focus:border-[#B08B45] ${
            isDark
              ? 'bg-[#171717] border-white/20 text-white placeholder-stone-400'
              : 'bg-[#FFFFFF] border-[#171717]/20 text-[#171717] placeholder-[#737373]'
          }`}
        />
        <button
          type="submit"
          disabled={submitting}
          className={`min-h-[44px] px-5 py-2.5 rounded-sm text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 ${
            isDark
              ? 'bg-[#B08B45] hover:bg-[#C29B52] text-[#171717]'
              : 'bg-[#171717] hover:bg-[#292929] text-[#F5F3EF]'
          }`}
        >
          {submitting ? t.common.loading : t.newsletter.subscribeBtn}
        </button>
      </form>

      {(status === 'success' || status === 'duplicate' || status === 'unsubscribed') && (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 text-xs ${
            isDark ? 'text-emerald-300' : 'text-emerald-800'
          }`}
        >
          <p className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{message}</span>
          </p>
          {status === 'duplicate' && email.trim() && (
            <button
              type="button"
              onClick={() => void handleUnsubscribe()}
              className={`underline cursor-pointer ${
                isDark ? 'text-stone-300 hover:text-white' : 'text-[#292929] hover:text-[#171717]'
              }`}
            >
              {t.fullstack.unsubscribeBtn}
            </button>
          )}
        </div>
      )}
      {status === 'error' && (
        <p className={`flex items-center gap-1.5 text-xs ${isDark ? 'text-red-300' : 'text-red-700'}`}>
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{message || t.newsletter.errorMsg}</span>
        </p>
      )}
      <p className={`text-xs ${isDark ? 'text-stone-400' : 'text-[#525252]'}`}>
        {t.newsletter.privacyNote}
      </p>
    </div>
  );
}
