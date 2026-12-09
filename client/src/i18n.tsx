import { createContext, useContext, useState, type ReactNode } from 'react';

export type Lang = 'tr' | 'en';

type LangCtx = {
  lang: Lang;
  setLang: (l: Lang) => void;
};

const LanguageContext = createContext<LangCtx>({ lang: 'tr', setLang: () => {} });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      return localStorage.getItem('vp_lang') === 'en' ? 'en' : 'tr';
    } catch {
      return 'tr';
    }
  });

  function setLang(next: Lang) {
    setLangState(next);
    try {
      localStorage.setItem('vp_lang', next);
    } catch {
      // ignore storage errors
    }
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  return useContext(LanguageContext);
}
