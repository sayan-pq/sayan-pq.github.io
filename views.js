(() => {
    const section = document.getElementById('views');
    const endpoint = section.dataset.counter;
    if (!endpoint || location.origin !== 'https://sayan-pq.github.io' || window !== window.top) return;

    const format = new Intl.NumberFormat('en-US');
    const regions = new Intl.DisplayNames(['en'], { type: 'region' });
    const name = code => code === 'XX' ? 'Unknown location' : regions.of(code);
    const viewCount = n => format.format(n) + (n === 1 ? ' view' : ' views');
    const list = section.querySelector('#country-views');
    const detail = section.querySelector('.view-detail');
    const shapes = new Map();

    function clearDetail() {
        detail.textContent = '';
        section.querySelector('.highlighted')?.classList.remove('highlighted');
    }

    function showDetail(code, count, anchor) {
        clearDetail();
        detail.textContent = name(code) + ' · ' + viewCount(count);
        detail.style.top = anchor.offsetTop + 'px';
        shapes.get(code)?.classList.add('highlighted');
    }

    function addFlag({ country, count }) {
        const row = document.createElement('li');
        const button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('aria-label', name(country) + ', ' + viewCount(count));
        const flag = document.createElement('span');
        flag.setAttribute('aria-hidden', 'true');
        if (country === 'XX') flag.textContent = '🌐';
        else flag.className = 'flag:' + country;
        button.append(flag, format.format(count));

        const show = () => showDetail(country, count, button);
        button.addEventListener('pointerenter', show);
        button.addEventListener('focus', show);
        button.addEventListener('click', show);
        button.addEventListener('blur', clearDetail);
        button.addEventListener('pointerleave', event => {
            if (event.pointerType !== 'touch') clearDetail();
        });
        row.append(button);
        list.append(row);
    }

    async function drawMap(countries) {
        const response = await fetch('views-map.json');
        if (!response.ok) return;
        const { paths } = await response.json();
        const counts = new Map(countries.map(row => [row.country, row.count]));
        const max = Math.max(...countries.filter(row => paths[row.country]).map(row => row.count));
        if (!(max > 0)) return;

        const svg = section.querySelector('svg');
        for (const [code, outline] of Object.entries(paths)) {
            const count = counts.get(code) || 0;
            const shape = document.createElementNS(svg.namespaceURI, 'path');
            shape.setAttribute('d', outline);
            if (count) {
                shape.classList.add('visited');
                shape.style.setProperty('--intensity', 0.45 + 0.55 * Math.sqrt(count / max));
            }
            shapes.set(code, shape);
            const show = () => showDetail(code, count, list);
            shape.addEventListener('pointerenter', show);
            shape.addEventListener('click', show);
            svg.append(shape);
        }
        svg.addEventListener('pointerleave', event => {
            if (event.pointerType !== 'touch') clearDetail();
        });
        section.querySelector('figure').hidden = false;
    }

    async function recordView() {
        const response = await fetch(endpoint, {
            method: 'POST',
            credentials: 'omit',
            referrerPolicy: 'strict-origin',
            signal: AbortSignal.timeout(8000)
        });
        if (!response.ok) return;
        const { total, countries } = await response.json();
        if (!Number.isSafeInteger(total) || total < 1 || !Array.isArray(countries) ||
            !countries.every(row => /^[A-Z]{2}$/.test(row.country) && Number.isSafeInteger(row.count) && row.count > 0) ||
            countries.reduce((sum, row) => sum + row.count, 0) !== total) return;

        section.querySelector('.view-total').textContent = format.format(total);
        list.style.setProperty('--digits', format.format(countries[0].count).length);
        countries.forEach(addFlag);
        const limit = 12;
        if (countries.length > limit) {
            const toggle = section.querySelector('.view-toggle');
            toggle.hidden = false;
            function expand(open) {
                clearDetail();
                Array.from(list.children).slice(limit).forEach(row => row.hidden = !open);
                toggle.textContent = open ? 'Show fewer' : 'Show all ' + countries.length + ' locations';
                toggle.setAttribute('aria-expanded', String(open));
            }
            toggle.addEventListener('click', () => expand(toggle.getAttribute('aria-expanded') === 'false'));
            expand(false);
        }
        document.addEventListener('pointerdown', event => {
            if (!section.contains(event.target)) clearDetail();
        });
        section.addEventListener('keydown', event => {
            if (event.key === 'Escape') clearDetail();
        });
        section.hidden = false;
        // Keep the accessible country list available if the optional map cannot load.
        drawMap(countries).catch(() => {});
    }

    // A failed POST may already have counted. Never retry it on the same page load.
    const start = () => recordView().catch(() => {});
    if (document.prerendering) document.addEventListener('prerenderingchange', start, { once: true });
    else start();
})();
