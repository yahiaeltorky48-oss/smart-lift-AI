


import React from 'react';
import type { Language, Translations, User } from '../types';

interface HeaderProps {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: { [key: string]: string };
  user: User | null;
  onSignOut: () => void;
  authError: string | null;
}

const LanguageSwitcher: React.FC<Pick<HeaderProps, 'language' | 'setLanguage'>> = ({ language, setLanguage }) => {
  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'ar' : 'en');
  };

  return (
    <button
      onClick={toggleLanguage}
      className="flex items-center space-x-2 rtl:space-x-reverse bg-surface-bg px-4 py-2 rounded-md hover:bg-secondary transition-colors duration-200"
    >
      <GlobeIcon />
      <span className="font-semibold">{language === 'en' ? 'العربية' : 'English'}</span>
    </button>
  );
};

const UserProfile: React.FC<Pick<HeaderProps, 'user' | 'onSignOut' | 't' | 'authError'>> = ({ user, onSignOut, t, authError }) => {
  if (authError) {
    return (
      <div className="flex items-center p-2 rounded-md bg-red-900/50 border border-red-500/50" title={authError}>
        <ErrorIcon />
        <span className="text-xs text-red-300 ml-2 rtl:mr-2">{t.auth_error_short}</span>
      </div>
    );
  }

  if (!user) {
    return (
      <div id="google-signin-button" className="flex items-center"></div>
    );
  }

  return (
    <div className="flex items-center space-x-3 rtl:space-x-reverse">
      <img src={user.picture} alt={user.name} className="w-10 h-10 rounded-full" />
      <div>
        <p className="font-semibold text-text-primary">{user.name}</p>
      </div>
      <button
        onClick={onSignOut}
        className="bg-secondary hover:bg-secondary-dark text-white font-bold py-2 px-4 rounded-md transition-colors"
      >
        {t.sign_out}
      </button>
    </div>
  );
};


export const Header: React.FC<HeaderProps> = ({ language, setLanguage, t, user, onSignOut, authError }) => {
  return (
    <header className="bg-surface-bg shadow-md">
      <div className="container mx-auto px-4 md:px-6 py-4 flex justify-between items-center">
        <div className="flex items-center space-x-3 rtl:space-x-reverse">
          <WrenchScrewdriverIcon />
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-text-primary">{t.app_title}</h1>
            <p className="text-sm text-text-secondary hidden md:block">{t.app_subtitle}</p>
          </div>
        </div>
        <div className="flex items-center space-x-4 rtl:space-x-reverse">
            <LanguageSwitcher language={language} setLanguage={setLanguage} />
            <UserProfile user={user} onSignOut={onSignOut} t={t} authError={authError} />
        </div>
      </div>
    </header>
  );
};


const GlobeIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM4.332 8.027a6.012 6.012 0 011.912-2.706C6.512 5.73 6.974 6 7.5 6A1.5 1.5 0 019 7.5V8a2 2 0 004 0 2 2 0 011.523-1.943A5.998 5.998 0 0116 10c0 .994-.22 1.934-.617 2.765a1.5 1.5 0 01-1.412 1.235 1.5 1.5 0 01-1.412-1.235A6.01 6.01 0 0112 12v-.5A1.5 1.5 0 0010.5 10h-1A1.5 1.5 0 008 11.5V12a6.01 6.01 0 01-1.883 4.235 1.5 1.5 0 01-1.412 1.235 1.5 1.5 0 01-1.412-1.235A5.998 5.998 0 014 10c0-.58.077-1.138.223-1.668a1.5 1.5 0 011.109-.905z" clipRule="evenodd" />
    </svg>
);

const WrenchScrewdriverIcon: React.FC = () => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-primary">
    <path strokeLinecap="round" strokeLinejoin="round" d="M11.42 15.17 17.25 21A2.652 2.652 0 0 0 21 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.664 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 1 1-3.586-3.586l6.837-5.63m5.108-.233c.55-.162 1.163-.188 1.743-.14a4.5 4.5 0 0 0 4.486-6.336l-3.276 3.277a3.004 3.004 0 0 1-4.243-4.243l3.275-3.275a4.5 4.5 0 0 0-6.336 4.486c.046.58.143 1.163.304 1.743m-4.5 2.06-2.06-2.06a4.5 4.5 0 0 0-6.336 6.336l2.06 2.06a4.5 4.5 0 0 0 6.336-6.336Z" />
  </svg>
);

const ErrorIcon: React.FC = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-red-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
);