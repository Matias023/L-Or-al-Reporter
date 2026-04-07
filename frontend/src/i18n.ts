import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import es from './locales/es.json';
import en from './locales/en.json';

i18n
  .use(LanguageDetector) // Detecta idioma del navegador
  .use(initReactI18next) // Integración con React
  .init({
    resources: {
      es: { translation: es },
      en: { translation: en },
    },
    fallbackLng: 'es', // Idioma por defecto si no se detecta
    lng: localStorage.getItem('app_language') || undefined, // Usar idioma guardado o detectar
    detection: {
      order: ['localStorage', 'navigator'], // Prioridad: localStorage > navegador
      caches: ['localStorage'], // Guardar selección en localStorage
      lookupLocalStorage: 'app_language',
    },
    interpolation: {
      escapeValue: false, // React ya escapa por defecto
    },
  });

export default i18n;
