// Run in the head so a saved preference applies before the first paint.
(() => {
    const key = 'site-theme';
    const device = window.matchMedia('(prefers-color-scheme: dark)');
    const root = document.documentElement;
    const systemTheme = () => device.matches ? 'dark' : 'light';
    let preference;
    let button;

    function applyTheme() {
        const theme = preference || systemTheme();
        if (button) {
            const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
            button.title = label;
            button.setAttribute('aria-label', label);
        }
        if (root.dataset.theme !== theme) {
            root.dataset.theme = theme;
            window.dispatchEvent(new Event('themechange'));
        }
    }

    function readPreference() {
        try {
            const saved = localStorage.getItem(key);
            preference = saved === 'dark' || saved === 'light' ? saved : null;
        } catch {
            // Browsers that block storage can still switch themes on this page.
        }
        applyTheme();
    }

    readPreference();
    device.addEventListener('change', applyTheme);
    window.addEventListener('storage', event => {
        if (event.key === key || event.key === null) readPreference();
    });
    window.addEventListener('pageshow', event => {
        if (event.persisted) readPreference();
    });

    // Embedded visualizations follow the parent page and need no second button.
    if (window !== window.top && document.currentScript.hasAttribute("data-embedded")) return;

    document.addEventListener('DOMContentLoaded', () => {
        button = document.createElement('button');
        button.type = 'button';
        button.className = 'theme-toggle';
        button.innerHTML = `
            <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                 stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path class="moon" d="M20.8 14.1A9 9 0 0 1 9.9 3.2 9 9 0 1 0 20.8 14.1Z"/>
                <g class="sun">
                    <circle cx="12" cy="12" r="4"/>
                    <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/>
                </g>
            </svg>`;
        button.addEventListener('click', () => {
            const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
            // Switching back to the device's theme resumes automatic updates.
            preference = next === systemTheme() ? null : next;
            applyTheme();
            try {
                if (preference) localStorage.setItem(key, preference);
                else localStorage.removeItem(key);
            } catch {
                // The current page already reflects the selection.
            }
        });
        applyTheme();
        const nav = document.querySelector('nav');
        if (nav) nav.append(button);
        else document.body.prepend(button);
    });
})();
