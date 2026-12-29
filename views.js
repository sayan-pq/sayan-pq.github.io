(() => {
    const section = document.getElementById('views');
    const endpoint = section.dataset.counter;
    if (!endpoint || location.origin !== 'https://sayan-pq.github.io' || window !== window.top) return;

    const format = new Intl.NumberFormat('en-US');
    const regions = new Intl.DisplayNames(['en'], { type: 'region' });
    const name = code => code === 'XX' ? 'Unknown location' : regions.of(code);
    const viewCount = n => format.format(n) + (n === 1 ? ' view' : ' views');

    async function drawMap(countries) {
        const response = await fetch('views-map.json');
        if (!response.ok) return;
        const { paths } = await response.json();
        const counts = new Map(countries.map(row => [row.country, row.count]));
        const max = Math.max(...countries.filter(row => paths[row.country]).map(row => row.count));
        if (!(max > 0)) return;

        const svg = section.querySelector('svg');
        const caption = section.querySelector('figcaption');
        const hint = caption.textContent;
        for (const [code, outline] of Object.entries(paths)) {
            const count = counts.get(code) || 0;
            const shape = document.createElementNS(svg.namespaceURI, 'path');
            shape.setAttribute('d', outline);
            if (count) {
                shape.classList.add('visited');
                shape.style.fillOpacity = 0.45 + 0.55 * Math.sqrt(count / max);
            }
            shape.addEventListener('pointerenter', () => {
                caption.textContent = name(code) + ' · ' + viewCount(count);
            });
            svg.append(shape);
        }
        svg.addEventListener('pointerleave', event => {
            if (event.pointerType !== 'touch') caption.textContent = hint;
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

        const locations = countries.filter(row => row.country !== 'XX').length;
        section.querySelector('p').textContent = format.format(total) + ' total' +
            (locations > 1 ? ' · ' + locations + ' countries and regions' : '');

        const list = section.querySelector('ul');
        const limit = 5;
        for (const { country, count } of countries) {
            const row = document.createElement('li');
            const value = document.createElement('strong');
            value.textContent = format.format(count);
            row.append(name(country), value);
            list.append(row);
        }
        if (countries.length > limit) {
            const toggle = section.querySelector('button');
            toggle.hidden = false;
            function expand(open) {
                Array.from(list.children).slice(limit).forEach(row => row.hidden = !open);
                toggle.textContent = open ? 'Show fewer' : 'Show all ' + countries.length + ' locations';
                toggle.setAttribute('aria-expanded', String(open));
            }
            toggle.addEventListener('click', () => expand(toggle.getAttribute('aria-expanded') === 'false'));
            expand(false);
        }
        section.hidden = false;
        // Keep the accessible country list available if the optional map cannot load.
        drawMap(countries).catch(() => {});
    }

    // A failed POST may already have counted. Never retry it on the same page load.
    const start = () => recordView().catch(() => {});
    if (document.prerendering) document.addEventListener('prerenderingchange', start, { once: true });
    else start();
})();
