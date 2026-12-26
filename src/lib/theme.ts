export const THEME_COOKIE = "theme";

const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

export function toggleTheme() {
    const isDark = document.documentElement.classList.toggle("dark");
    document.cookie = `${THEME_COOKIE}=${isDark ? "dark" : "light"}; path=/; max-age=${ONE_YEAR_IN_SECONDS}; samesite=lax`;
}
