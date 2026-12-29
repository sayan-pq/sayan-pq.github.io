import { Miniflare } from 'miniflare';
import assert from 'node:assert/strict';
import test from 'node:test';

function startWorker(t) {
    const worker = new Miniflare({
        modules: true,
        scriptPath: 'worker.js',
        compatibilityDate: '2025-10-08',
        d1Databases: ['DB'],
        cf: false
    });
    t.after(() => worker.dispose());
    return worker;
}

const url = 'https://counter.example/';
const origin = 'https://sayan-pq.github.io';

test('the first visit can initialize a fresh database without a prior GET', async t => {
    const worker = startWorker(t);
    const first = await worker.dispatchFetch(url, {
        method: 'POST', headers: { Origin: origin }, cf: { country: 'US' }
    });
    assert.deepEqual(await first.json(), { total: 1, countries: [{ country: 'US', count: 1 }] });
});

test('only homepage POSTs increment D1, including concurrent views', async t => {
    const worker = startWorker(t);
    const read = async () => (await worker.dispatchFetch(url)).json();
    const count = country => worker.dispatchFetch(url, {
        method: 'POST', headers: { Origin: origin }, cf: { country }
    });
    for (const headers of [{}, { Origin: 'https://other.example' }]) {
        const response = await worker.dispatchFetch(url, { method: 'POST', headers });
        assert.equal(response.status, 403);
    }
    assert.deepEqual(await read(), { total: 0, countries: [] });

    const first = await count('IN');
    assert.equal(first.headers.get('access-control-allow-origin'), origin);
    assert.equal(first.headers.get('cache-control'), 'no-store');
    assert.equal(first.headers.get('set-cookie'), null);
    assert.deepEqual(await first.json(), { total: 1, countries: [{ country: 'IN', count: 1 }] });

    const views = ['IN', 'GB', 'T1', undefined, ...Array(10).fill('US')];
    await Promise.all(views.map(async code => (await count(code)).json()));
    assert.deepEqual(await read(), {
        total: 15,
        countries: [
            { country: 'US', count: 10 },
            { country: 'IN', count: 2 },
            { country: 'XX', count: 2 },
            { country: 'GB', count: 1 }
        ]
    });
});
