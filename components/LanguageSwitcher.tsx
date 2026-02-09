import React, { useState, useRef, useEffect } from 'react';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { useLanguage, Language } from '../contexts/LanguageContext';

const LANGUAGES: { code: Language; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'pt', label: 'Português' },
  { code: 'es', label: 'Español' },
];

const LanguageSwitcher: React.FC = () => {
  const { language, setLanguage } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (code: Language) => {
    setLanguage(code);
    setIsOpen(false);
  };

  return (
    <div 
      ref={containerRef} 
      className="absolute top-6 right-6 z-[60]" // z-[60] to sit above modals/overlays
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`
          flex items-center gap-2 px-3 py-2 rounded-full border transition-all duration-300 backdrop-blur-md
          ${isOpen 
            ? 'bg-white border-rose-200 text-rose-500 shadow-md' 
            : 'bg-white/60 border-slate-100 text-slate-500 hover:bg-white hover:text-rose-400 hover:shadow-sm'
          }
        `}
        aria-label="Change Language"
      >
        <Globe size={16} />
        <span className="text-xs font-bold uppercase tracking-wide">{language}</span>
        <ChevronDown size={12} className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      <div 
        className={`
          absolute top-full right-0 mt-2 w-40 bg-white rounded-2xl shadow-xl border border-slate-100 p-1.5 transform transition-all duration-200 origin-top-right
          ${isOpen ? 'opacity-100 scale-100 translate-y-0' : 'opacity-0 scale-95 -translate-y-2 pointer-events-none'}
        `}
      >
        {LANGUAGES.map((lang) => (
          <button
            key={lang.code}
            onClick={() => handleSelect(lang.code)}
            className={`
              w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-colors
              ${language === lang.code 
                ? 'bg-rose-50 text-rose-500' 
                : 'text-slate-600 hover:bg-slate-50'
              }
            `}
          >
            <div className="flex items-center gap-2">
              <span>{lang.label}</span>
            </div>
            {language === lang.code && <Check size={14} />}
          </button>
        ))}
      </div>
    </div>
  );
};

export default LanguageSwitcher;
