import { createContext, useContext, useEffect, useState } from 'react';

const AccessibilityContext = createContext(null);

const SCALE_MAP = {
  normal: '16px',
  large: '18px',
  xlarge: '20px',
};

export const AccessibilityProvider = ({ children }) => {
  const [fontScale, setFontScale] = useState(
    () => localStorage.getItem('elderwell_font_scale') || 'normal'
  );
  const [highContrast, setHighContrast] = useState(
    () => localStorage.getItem('elderwell_high_contrast') === 'true'
  );

  useEffect(() => {
    document.documentElement.style.fontSize = SCALE_MAP[fontScale] || '16px';
    localStorage.setItem('elderwell_font_scale', fontScale);
  }, [fontScale]);

  useEffect(() => {
    document.documentElement.classList.toggle('high-contrast', highContrast);
    localStorage.setItem('elderwell_high_contrast', String(highContrast));
  }, [highContrast]);

  const increaseFont = () => {
    setFontScale((prev) => (prev === 'normal' ? 'large' : 'xlarge'));
  };

  const decreaseFont = () => {
    setFontScale((prev) => (prev === 'xlarge' ? 'large' : 'normal'));
  };

  const resetFont = () => setFontScale('normal');

  return (
    <AccessibilityContext.Provider
      value={{
        fontScale,
        setFontScale,
        highContrast,
        setHighContrast,
        increaseFont,
        decreaseFont,
        resetFont,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
};

export const useAccessibility = () => {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) throw new Error('useAccessibility must be used inside AccessibilityProvider');
  return ctx;
};