document.addEventListener('DOMContentLoaded', () => {
    if ('scrollRestoration' in history) {
        history.scrollRestoration = 'manual';
    }
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
    }

    const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const toastRegion = document.getElementById('toast-region');
    function showToast(message, variant = 'info', duration = 3000) {
        if (!toastRegion || !message) return;
        const toast = document.createElement('div');
        toast.className = `toast toast--${variant}`;
        toast.setAttribute('role', variant === 'error' ? 'alert' : 'status');
        toast.textContent = message;
        toastRegion.appendChild(toast);
        requestAnimationFrame(() => toast.classList.add('is-visible'));
        window.setTimeout(() => {
            toast.classList.remove('is-visible');
            window.setTimeout(() => toast.remove(), prefersReduced ? 0 : 200);
        }, duration);
    }

    function normalizeEmotion(raw) {
        const val = (raw || '').trim();
        if (val === 'Senang/Suka' || val === 'Senang') return 'Senang/Suka';
        if (val === 'Marah') return 'Marah';
        return 'Sedih/Takut';
    }

    function emotionClass(label) {
        const norm = normalizeEmotion(label);
        if (norm === 'Senang/Suka') return 'emotion-pos';
        if (norm === 'Marah') return 'emotion-mrh';
        return 'emotion-neg';
    }

    function animateCount(el) {
        const target = parseFloat((el.dataset.countTarget || '').replace(',', '.'));
        if (Number.isNaN(target)) return;
        const decimals = parseInt(el.dataset.decimals || '0', 10);
        const suffix = el.dataset.suffix || '';
        if (prefersReduced || target === 0) {
            el.textContent = `${target.toFixed(decimals).replace('.', ',')}${suffix}`;
            return;
        }
        const duration = 420;
        const start = performance.now();
        function step(now) {
            const p = Math.min(1, (now - start) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = `${(target * eased).toFixed(decimals).replace('.', ',')}${suffix}`;
            if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    }

    document.querySelectorAll('[data-count-target]').forEach((el) => {
        if (el.closest('#result-content') && document.getElementById('result-box')?.dataset.hasResult !== '1') return;
        animateCount(el);
    });

    requestAnimationFrame(() => {
        document.querySelectorAll('[data-bar-width]').forEach((el) => {
            const raw = parseFloat((el.dataset.barWidth || '').replace(',', '.'));
            if (!Number.isNaN(raw)) el.style.width = `${Math.max(0, Math.min(100, raw))}%`;
        });
        document.querySelectorAll('.prob-fill[data-width]').forEach((el, idx) => {
            const raw = parseFloat((el.dataset.width || '').replace(',', '.'));
            if (!Number.isNaN(raw)) {
                window.setTimeout(() => { el.style.width = `${Math.max(0, Math.min(100, raw))}%`; }, prefersReduced ? 0 : idx * 65);
            }
        });
    });

    // Riwayat Prediksi (localStorage sesi browser)
    const HISTORY_KEY = 'emosi_ulasan_history_v1';
    const historyList = document.getElementById('history-list');
    const historySearch = document.getElementById('history-search');
    const clearHistoryBtn = document.getElementById('clear-history');
    let activeFilter = 'all';

    function loadHistory() {
        try {
            const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
            return Array.isArray(parsed) ? parsed : [];
        } catch (_) {
            return [];
        }
    }

    function saveHistory(items) {
        try {
            localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 30)));
        } catch (_) {}
    }

    const resultBox = document.getElementById('result-box');
    if (resultBox && resultBox.dataset.hasResult === '1') {
        const text = (resultBox.dataset.text || '').trim();
        const label = normalizeEmotion(resultBox.dataset.label || '');
        const labelText = resultBox.dataset.labelText || label;
        const emoji = resultBox.dataset.emoji || '💬';
        const score = (resultBox.dataset.score || '').replace(',', '.');
        if (text && label) {
            const current = loadHistory();
            const now = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
            const entry = { text, label, labelText, emoji, score, time: now };
            const isDupTop = current[0] && current[0].text === text && current[0].label === label && current[0].score === score;
            if (!isDupTop) {
                current.unshift(entry);
                saveHistory(current);
            }
        }
    }

    function renderHistory() {
        if (!historyList) return;
        const q = (historySearch?.value || '').trim().toLowerCase();
        const items = loadHistory().filter((item) => {
            const norm = normalizeEmotion(item.label);
            const matchFilter = activeFilter === 'all' || norm === activeFilter;
            const matchSearch = !q || (item.text || '').toLowerCase().includes(q) || (item.labelText || '').toLowerCase().includes(q);
            return matchFilter && matchSearch;
        });

        if (!items.length) {
            historyList.innerHTML = `<div class="empty-state compact"><span class="empty-emoji">🗂️</span><p>Belum ada ulasan yang dianalisis.</p><span>Riwayat prediksi teks akan muncul di sini.</span></div>`;
            return;
        }

        const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        historyList.innerHTML = items.map((item) => {
            const cls = emotionClass(item.label);
            const scoreFmt = item.score ? `${esc(String(item.score).replace('.', ','))}%` : '-';
            return `<div class="history-item"><p>${esc(item.text)}</p><div class="history-meta"><span class="emotion-marker ${cls}">${esc(item.emoji)} ${esc(item.labelText)}</span><span class="tabular">${scoreFmt}</span><span>${esc(item.time)}</span></div></div>`;
        }).join('');
    }

    historySearch?.addEventListener('input', renderHistory);
    document.querySelectorAll('.filter-chip[data-filter]').forEach((chip) => {
        chip.addEventListener('click', () => {
            document.querySelectorAll('.filter-chip').forEach((c) => c.classList.remove('is-active'));
            chip.classList.add('is-active');
            activeFilter = chip.dataset.filter || 'all';
            renderHistory();
        });
    });

    // Grafik bawah: CSV -> Probabilitas Prediksi Teks terakhir -> Kosong
    const grafikSection = document.getElementById('grafik');
    const donut = document.getElementById('emotion-donut');
    const tooltip = document.getElementById('chart-tooltip');

    function renderCharts() {
        if (!grafikSection || !donut) return;
        const csvTotal = parseFloat((grafikSection.dataset.csvTotal || '0').replace(',', '.'));
        const hasText = grafikSection.dataset.hasText === '1';

        let mode = 'empty';
        let pos = 0, mrh = 0, neg = 0, total = 100;

        if (csvTotal > 0) {
            mode = 'csv';
            pos = parseFloat((grafikSection.dataset.csvPos || '0').replace(',', '.'));
            mrh = parseFloat((grafikSection.dataset.csvMrh || '0').replace(',', '.'));
            neg = parseFloat((grafikSection.dataset.csvNeg || '0').replace(',', '.'));
            total = csvTotal;
        } else if (hasText) {
            mode = 'text';
            pos = parseFloat((grafikSection.dataset.textPos || '0').replace(',', '.'));
            mrh = parseFloat((grafikSection.dataset.textMrh || '0').replace(',', '.'));
            neg = parseFloat((grafikSection.dataset.textNeg || '0').replace(',', '.'));
            total = Math.max(pos + mrh + neg, 1);
        }

        const centerVal = document.getElementById('donut-center-val');
        const centerLabel = document.getElementById('donut-center-label');
        const barValPos = document.getElementById('bar-val-pos');
        const barValMrh = document.getElementById('bar-val-mrh');
        const barValNeg = document.getElementById('bar-val-neg');
        const barFillPos = document.getElementById('bar-fill-pos');
        const barFillMrh = document.getElementById('bar-fill-mrh');
        const barFillNeg = document.getElementById('bar-fill-neg');

        const radius = 56;
        const circumference = 2 * Math.PI * radius;
        const segments = [
            { el: donut.querySelector('.donut-seg--pos'), val: pos, label: '😊 Senang / Suka' },
            { el: donut.querySelector('.donut-seg--mrh'), val: mrh, label: '😠 Marah' },
            { el: donut.querySelector('.donut-seg--neg'), val: neg, label: '😞 Sedih / Kecewa' },
        ];

        if (mode === 'empty') {
            if (centerVal) centerVal.textContent = '0';
            if (centerLabel) centerLabel.textContent = 'Data';
            if (barValPos) barValPos.textContent = '0';
            if (barValMrh) barValMrh.textContent = '0';
            if (barValNeg) barValNeg.textContent = '0';
            if (barFillPos) barFillPos.style.width = '0%';
            if (barFillMrh) barFillMrh.style.width = '0%';
            if (barFillNeg) barFillNeg.style.width = '0%';
            segments.forEach((s) => { if (s.el) s.el.style.strokeDasharray = `0 ${circumference}`; });
            return;
        }

        const pctPos = ((pos / total) * 100).toFixed(1);
        const pctMrh = ((mrh / total) * 100).toFixed(1);
        const pctNeg = ((neg / total) * 100).toFixed(1);

        if (mode === 'csv') {
            if (centerVal) centerVal.textContent = String(csvTotal);
            if (centerLabel) centerLabel.textContent = 'Ulasan CSV';
            if (barValPos) barValPos.textContent = `${pos} (${pctPos}%)`;
            if (barValMrh) barValMrh.textContent = `${mrh} (${pctMrh}%)`;
            if (barValNeg) barValNeg.textContent = `${neg} (${pctNeg}%)`;
        } else {
            if (centerVal) centerVal.textContent = 'Teks';
            if (centerLabel) centerLabel.textContent = 'Probabilitas';
            if (barValPos) barValPos.textContent = `${pctPos}%`;
            if (barValMrh) barValMrh.textContent = `${pctMrh}%`;
            if (barValNeg) barValNeg.textContent = `${pctNeg}%`;
        }

        requestAnimationFrame(() => {
            if (barFillPos) barFillPos.style.width = `${Math.min(100, parseFloat(pctPos))}%`;
            if (barFillMrh) barFillMrh.style.width = `${Math.min(100, parseFloat(pctMrh))}%`;
            if (barFillNeg) barFillNeg.style.width = `${Math.min(100, parseFloat(pctNeg))}%`;
        });

        let offset = 0;
        segments.forEach((seg, i) => {
            if (!seg.el) return;
            const len = (seg.val / total) * circumference;
            seg.el.style.strokeDasharray = `${len} ${circumference}`;
            seg.el.style.strokeDashoffset = `${-offset}`;
            offset += len;

            const pct = i === 0 ? pctPos : i === 1 ? pctMrh : pctNeg;
            const unit = mode === 'csv' ? `${seg.val} (${pct}%)` : `${pct}%`;
            seg.el.onmousemove = (e) => {
                if (!tooltip) return;
                tooltip.hidden = false;
                tooltip.textContent = `${seg.label}: ${unit}`;
                tooltip.style.left = `${e.clientX + 12}px`;
                tooltip.style.top = `${e.clientY - 28}px`;
            };
            seg.el.onmouseleave = () => {
                if (tooltip) tooltip.hidden = true;
            };
        });
    }

    clearHistoryBtn?.addEventListener('click', () => {
        saveHistory([]);
        renderHistory();
        renderCharts();
        showToast('Riwayat sesi dibersihkan.', 'info', 2000);
    });
    renderHistory();
    renderCharts();

    // Bersihkan Hasil Prediksi CSV
    const clearCsvBtn = document.getElementById('clear-csv-result');
    clearCsvBtn?.addEventListener('click', async () => {
        try {
            await fetch('/bersihkan-csv', { method: 'POST' });
        } catch (_) {}

        document.getElementById('hasil-csv')?.remove();

        document.querySelectorAll('.dashboard-metrics .metric-value').forEach((el) => {
            el.textContent = '0';
        });
        const metricHints = document.querySelectorAll('.dashboard-metrics .metric-hint');
        if (metricHints[0]) metricHints[0].textContent = 'Belum ada batch CSV';
        for (let i = 1; i < metricHints.length; i++) metricHints[i].textContent = '0%';

        const dropTitle = document.getElementById('drop-title');
        const dropSub = document.getElementById('drop-sub');
        const fileMeta = document.getElementById('csv-file-meta');
        const fileInputEl = document.getElementById('berkas');
        if (dropTitle) dropTitle.textContent = 'Tarik dan lepas file CSV di sini';
        if (dropSub) dropSub.innerHTML = 'Format UTF-8 CSV dengan header kolom <code>ulasan</code>';
        if (fileMeta) fileMeta.hidden = true;
        if (fileInputEl) fileInputEl.value = '';

        if (grafikSection) {
            grafikSection.dataset.csvTotal = '0';
            grafikSection.dataset.csvPos = '0';
            grafikSection.dataset.csvMrh = '0';
            grafikSection.dataset.csvNeg = '0';
        }
        const caption = document.getElementById('chart-source-caption');
        if (caption) {
            caption.textContent = grafikSection?.dataset.hasText === '1'
                ? 'Sumber: Prediksi Teks (probabilitas %)'
                : 'Menunggu hasil Prediksi Teks atau Prediksi CSV';
        }

        renderCharts();
        showToast('Hasil prediksi CSV dibersihkan.', 'info', 2200);
    });

    // Textarea & 4-Step Pipeline Animation
    const textarea = document.getElementById('u');
    const charCount = document.getElementById('char-count');
    const tunggalForm = document.getElementById('ftunggal');
    const submitTunggal = document.getElementById('submit-tunggal');
    const pipelineSteps = document.getElementById('pipeline-steps');
    const hapusBtn = document.getElementById('hapus-ulasan');

    function syncCharCount() {
        if (textarea && charCount) charCount.textContent = `${textarea.value.length} karakter`;
    }
    syncCharCount();

    textarea?.addEventListener('input', () => { textarea.classList.remove('is-invalid'); syncCharCount(); });
    textarea?.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && tunggalForm) {
            e.preventDefault();
            tunggalForm.requestSubmit();
        }
    });

    document.addEventListener('click', (e) => {
        const sample = e.target.closest('.sample-btn[data-sample]');
        if (!sample || !textarea) return;
        textarea.value = sample.dataset.sample || '';
        textarea.classList.remove('is-invalid');
        syncCharCount();
        textarea.focus();
    });

    let submittingTunggal = false;
    tunggalForm?.addEventListener('submit', (e) => {
        if (!textarea?.value.trim()) {
            e.preventDefault();
            textarea?.classList.add('is-invalid');
            textarea?.focus();
            showToast('Masukkan teks ulasan terlebih dahulu.', 'warning', 2800);
            return;
        }
        if (submittingTunggal) return;
        e.preventDefault();
        submittingTunggal = true;
        if (submitTunggal) {
            submitTunggal.disabled = true;
            const btnText = submitTunggal.querySelector('.btn-text');
            if (btnText) btnText.textContent = 'Memproses…';
        }
        if (pipelineSteps) pipelineSteps.hidden = false;

        const steps = Array.from(pipelineSteps?.querySelectorAll('.step-item') || []);
        steps.forEach((step, idx) => {
            window.setTimeout(() => {
                steps.forEach((s, i) => {
                    s.classList.remove('is-active');
                    if (i < idx) s.classList.add('is-done');
                });
                step.classList.add('is-active');
            }, idx * 140);
        });

        window.setTimeout(() => tunggalForm.submit(), 560);
    });

    hapusBtn?.addEventListener('click', () => {
        if (textarea) { textarea.value = ''; textarea.classList.remove('is-invalid'); syncCharCount(); }
        document.getElementById('result-content')?.classList.add('is-hidden');
        document.getElementById('result-empty')?.classList.remove('is-hidden');
        if (resultBox) { resultBox.className = 'result-panel'; resultBox.dataset.hasResult = '0'; }
        if (pipelineSteps) pipelineSteps.hidden = true;
        textarea?.focus();
    });

    // CSV Upload
    const fileInput = document.getElementById('berkas');
    const drop = document.getElementById('drop');
    const csvForm = document.getElementById('fcsv');
    const chooseBtn = document.getElementById('choose-file');
    const fileHint = document.getElementById('file-hint');
    const fileMeta = document.getElementById('csv-file-meta');
    const fileNameEl = document.getElementById('csv-file-name');
    const fileSizeEl = document.getElementById('csv-file-size');
    const progressWrap = document.getElementById('csv-progress');
    const progressBar = document.getElementById('csv-progress-bar');

    function handleCsvFile(file) {
        if (!file || !csvForm) return;
        const ok = file.name.toLowerCase().endsWith('.csv') || file.type === 'text/csv';
        if (fileMeta && fileNameEl && fileSizeEl) {
            fileMeta.hidden = false;
            fileNameEl.textContent = file.name;
            fileSizeEl.textContent = `${(file.size / 1024).toFixed(1)} KB`;
        }
        if (!ok) {
            showToast('Format berkas harus .csv.', 'error', 3400);
            if (fileHint) fileHint.textContent = 'Format tidak valid.';
            return;
        }
        if (progressWrap && progressBar) {
            progressWrap.hidden = false;
            requestAnimationFrame(() => { progressBar.style.width = '85%'; });
        }
        if (fileHint) fileHint.textContent = 'Memproses baris ulasan…';
        if (chooseBtn) {
            chooseBtn.disabled = true;
            const label = chooseBtn.querySelector('.btn-text');
            if (label) label.textContent = 'Memproses…';
        }
        csvForm.submit();
    }

    chooseBtn?.addEventListener('click', () => fileInput?.click());
    fileInput?.addEventListener('change', () => { if (fileInput.files?.[0]) handleCsvFile(fileInput.files[0]); });
    if (drop && fileInput) {
        ['dragenter', 'dragover'].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('is-dragover'); }));
        ['dragleave', 'drop'].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove('is-dragover')));
        drop.addEventListener('drop', (e) => {
            e.preventDefault();
            const files = e.dataTransfer?.files;
            if (files?.length) { try { fileInput.files = files; } catch (_) {} handleCsvFile(files[0]); }
        });
    }

    // Sidebar Expandable Groups, Collapse & Mobile Drawer
    const appShell = document.getElementById('app-shell');
    const collapseBtn = document.getElementById('collapse-sidebar');
    const sidebar = document.getElementById('sidebar');
    const menuToggle = document.getElementById('menu-toggle');
    const backdrop = document.getElementById('drawer-backdrop');

    document.querySelectorAll('[data-group-toggle]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const group = btn.closest('.nav-group');
            if (!group) return;
            const willOpen = !group.classList.contains('is-open');
            group.classList.toggle('is-open', willOpen);
            btn.setAttribute('aria-expanded', String(willOpen));
            requestAnimationFrame(syncNavIndicator);
        });
    });

    collapseBtn?.addEventListener('click', () => {
        const next = !(appShell?.classList.contains('is-sidebar-collapsed') || false);
        appShell?.classList.toggle('is-sidebar-collapsed', next);
        collapseBtn.setAttribute('aria-expanded', String(!next));
        requestAnimationFrame(syncNavIndicator);
    });

    function setDrawer(open) {
        sidebar?.classList.toggle('is-open', open);
        if (backdrop) backdrop.hidden = !open;
        menuToggle?.setAttribute('aria-expanded', String(open));
    }
    menuToggle?.addEventListener('click', () => setDrawer(!(sidebar?.classList.contains('is-open') || false)));
    backdrop?.addEventListener('click', () => setDrawer(false));

    // Sliding Active Navigation + Logo to Beranda
    const sideNav = document.getElementById('side-nav');
    const indicator = document.getElementById('nav-indicator');
    const navLinks = Array.from(document.querySelectorAll('[data-nav]'));
    const breadcrumbTitle = document.getElementById('page-title-crumb');
    const contentStage = document.getElementById('beranda');
    const topbarHeight = 58;

    const labelMap = {
        beranda: 'Beranda',
        tunggal: 'Prediksi Teks',
        csv: 'Prediksi CSV',
        model: 'SVM Linear',
        tfidf: 'TF-IDF',
    };

    function syncNavIndicator() {
        if (!sideNav || !indicator) return;
        const active = sideNav.querySelector('a[aria-current="page"]');
        if (!active || active.offsetParent === null) {
            indicator.style.opacity = '0';
            return;
        }
        indicator.style.opacity = '1';
        indicator.style.height = `${active.offsetHeight}px`;
        indicator.style.transform = `translate3d(0, ${active.offsetTop}px, 0)`;
    }

    function setActiveNav(key) {
        navLinks.forEach((el) => {
            if (el.tagName !== 'A') return;
            if (el.dataset.nav === key) el.setAttribute('aria-current', 'page');
            else el.removeAttribute('aria-current');
        });
        if (key === 'tunggal' || key === 'csv') {
            const g = document.getElementById('group-prediksi');
            g?.classList.add('is-open');
            g?.querySelector('[data-group-toggle]')?.setAttribute('aria-expanded', 'true');
        }
        if (key === 'model' || key === 'tfidf') {
            const g = document.getElementById('group-model');
            g?.classList.add('is-open');
            g?.querySelector('[data-group-toggle]')?.setAttribute('aria-expanded', 'true');
        }
        if (breadcrumbTitle && labelMap[key]) breadcrumbTitle.textContent = labelMap[key];
        requestAnimationFrame(syncNavIndicator);
    }

    let scrollLock = false;
    function navigateTo(key) {
        setActiveNav(key);
        setDrawer(false);
        if (!prefersReduced && contentStage) {
            contentStage.classList.remove('is-gliding');
            void contentStage.offsetWidth;
            contentStage.classList.add('is-gliding');
        }
        scrollLock = true;
        if (key === 'beranda') {
            window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
        } else {
            const targetId = key === 'tfidf' ? 'model' : key;
            const target = document.getElementById(targetId);
            if (target) {
                const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - (topbarHeight + 24));
                window.scrollTo({ top, behavior: prefersReduced ? 'auto' : 'smooth' });
            }
        }
        history.replaceState(null, '', `#${key}`);
        window.setTimeout(() => { scrollLock = false; }, 450);
    }

    navLinks.forEach((link) => {
        link.addEventListener('click', (e) => {
            const key = link.dataset.nav;
            if (!key) return;
            e.preventDefault();
            navigateTo(key);
        });
    });

    window.addEventListener('resize', syncNavIndicator, { passive: true });
    window.addEventListener('scroll', () => {
        if (!scrollLock && window.scrollY < 120) setActiveNav('beranda');
    }, { passive: true });

    const initialHash = window.location.hash.replace('#', '');
    if (labelMap[initialHash]) setActiveNav(initialHash);
    else { window.scrollTo(0, 0); syncNavIndicator(); }
});