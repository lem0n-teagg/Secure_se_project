// src/lib/switchingThemes.ts
export type Theme = 'light' | 'dark';
type CarbonTheme = 'white' | 'g100';

const themeMap: Record<Theme, CarbonTheme> = {
    light: 'white',
    dark: 'g100',
};

export function switchTheme(theme: Theme): Theme {
    if (typeof document === "undefined") {
        return theme;
    }

    const root = document.documentElement;

    const carbonTheme = themeMap[theme];
    root.setAttribute('theme', carbonTheme);

    root.dataset.theme = theme;
    root.style.colorScheme = theme;

    return theme;
}

export function switchThemeToSystemPreference(): Theme {
    let theme: Theme = 'light';
    if (typeof window !== "undefined" && window.matchMedia) {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        theme = prefersDark ? 'dark' : 'light';
    }
    return switchTheme(theme);
}