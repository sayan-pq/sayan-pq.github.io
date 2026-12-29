const homepage = 'https://sayan-pq.github.io';

export default {
    async fetch(request, env) {
        if (new URL(request.url).pathname !== '/') {
            return new Response('Not found', { status: 404 });
        }

        // Opening the Worker URL shows the totals without recording a view.
        const record = request.method === 'POST';
        if (!record && request.method !== 'GET') {
            return new Response(null, { status: 405, headers: { Allow: 'GET, POST' } });
        }
        if (record && request.headers.get('Origin') !== homepage) {
            return new Response(null, { status: 403 });
        }

        const statements = [];
        if (record) {
            // Use Cloudflare's country estimate. XX covers unknown and Tor locations.
            const code = request.cf?.country;
            const country = /^[A-Z]{2}$/.test(code) ? code : 'XX';
            statements.push(env.DB.prepare(`
                INSERT INTO views (country, count) VALUES (?, 1)
                ON CONFLICT(country) DO UPDATE SET count = count + 1
            `).bind(country));
        }

        // A single D1 transaction includes this view in the returned breakdown.
        statements.push(env.DB.prepare('SELECT country, count FROM views ORDER BY count DESC, country'));
        const batch = await env.DB.batch(statements);
        const countries = batch.at(-1).results;
        const total = countries.reduce((sum, row) => sum + row.count, 0);
        return Response.json({ total, countries }, {
            headers: {
                'Access-Control-Allow-Origin': homepage,
                'Cache-Control': 'no-store'
            }
        });
    }
};
