'use client';

import { useEffect } from 'react';
import { setThemeVariables } from '@/lib/theme';

export function ThemeInitializer() {
  useEffect(() => {
    const saved = localStorage.getItem('vakitmatik_ui_prefs');

    if (saved) {
      const parsed = JSON.parse(saved);
      setThemeVariables(parsed.theme);
    } else {
      setThemeVariables('A');
    }
  }, []);

  return null;
}
