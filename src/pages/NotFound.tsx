import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';

export function NotFound() {
  const { t } = useLanguage();
  useDocumentMeta(t.common.notFoundTitle, t.common.notFoundDesc);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-24 text-center space-y-5">
      <p className="font-mono text-sm text-[#8C6A2B] tabular-nums">404</p>
      <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#171717]">
        {t.common.notFoundTitle}
      </h1>
      <p className="text-sm sm:text-base text-[#292929] leading-relaxed">{t.common.notFoundDesc}</p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 px-5 py-3 rounded-sm bg-[#171717] hover:bg-[#292929] text-[#F5F3EF] text-sm font-semibold transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.common.returnHome}</span>
      </Link>
    </div>
  );
}
