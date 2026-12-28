(function () {
    const STORAGE_KEY = 'emosi_ulasan_theme';
    const root = document.documentElement;
    let lockTimer = null;

    function readSavedTheme() {
        try {
            const value = localStorage.getItem(STORAGE_KEY);
            return value === 'dark' || value === 'light' ? value : null;
        } catch (_) {
            return null;
        }
    }

    function writeSavedTheme(theme) {
        try {
            localStorage.setItem(STORAGE_KEY, theme);
        } catch (_) {
            // Abaikan jika storage diblokir
        }
    }

    function syncSwitches(theme) {
        const isDark = theme === 'dark';
        document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
            btn.setAttribute('aria-checked', String(isDark));
            btn.setAttribute('aria-label', isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap');
            btn.dataset.state = isDark ? 'dark' : 'light';
        });
    }

    function applyTheme(theme, options = {}) {
        const { persist = false, animate = false } = options;
        const next = theme === 'dark' ? 'dark' : 'light';

        if (!animate) {
            root.classList.add('theme-no-transition');
        }

        root.setAttribute('data-theme', next);
        syncSwitches(next);

        if (persist) {
            writeSavedTheme(next);
        }

        if (!animate) {
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    root.classList.remove('theme-no-transition');
                });
            });
        }
    }

    // Selalu mulai dari tema terang unless user sudah memilih gelap sebelumnya
    const initialTheme = readSavedTheme() || 'light';
    applyTheme(initialTheme, { persist: false, animate: false });

    document.addEventListener('DOMContentLoaded', () => {
        syncSwitches(root.getAttribute('data-theme') || 'light');

        document.addEventListener('click', (event) => {
            const toggle = event.target.closest('[data-theme-toggle]');
            if (!toggle) return;

            event.preventDefault();
            if (toggle.dataset.busy === '1') return;

            toggle.dataset.busy = '1';
            const current = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
            const next = current === 'dark' ? 'light' : 'dark';

            applyTheme(next, { persist: true, animate: true });

            clearTimeout(lockTimer);
            lockTimer = setTimeout(() => {
                toggle.dataset.busy = '0';
            }, 220);
        });
    });
})();