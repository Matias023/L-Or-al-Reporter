import { useTranslation } from 'react-i18next';
import { Languages } from 'lucide-react';

export default function LanguageToggle() {
  const { i18n } = useTranslation();

  const toggleLanguage = () => {
    const newLang = i18n.language === 'es' ? 'en' : 'es';
    i18n.changeLanguage(newLang);
    localStorage.setItem('app_language', newLang);
  };

  const currentLang = i18n.language === 'es' ? 'ES' : 'EN';

  return (
    <button
      onClick={toggleLanguage}
      className="flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[rgba(0,255,133,0.05)] px-4 py-2 font-bold text-[var(--text-soft)] transition hover:bg-[rgba(0,255,133,0.12)]"
      title={`Switch to ${i18n.language === 'es' ? 'English' : 'Español'}`}
    >
      <Languages className="h-5 w-5 text-[var(--accent)]" />
      <span className="text-sm">{currentLang}</span>
    </button>
  );
}
