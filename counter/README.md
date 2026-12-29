# Homepage views

[Deploy to Cloudflare](https://deploy.workers.cloudflare.com/?url=https://github.com/sayan-pq/sayan-pq.github.io/tree/main/counter)

Sign in to Cloudflare, select a new repository for the Worker, and keep the D1 binding named `DB`. The button copies only this folder, creates the database, and replaces the template database ID in the copy. Keep `npm run deploy` as the deploy command so the table is created before the Worker starts.

Open the production `https://…workers.dev/` URL. An empty database should return `{"total":0,"countries":[]}`. Put this public URL in the homepage's `data-counter` attribute and publish the homepage. No API token belongs in the website. Clear the attribute to disable counting.

The Worker accepts a POST from the homepage origin for each page load. A GET reads the totals without changing them. D1 holds one aggregate per country or region, including an unknown bucket for unlocated requests. Reloads count again. Requests blocked by the browser are missing, and automated traffic can affect these public counts. The origin check restricts browser submissions, but clients can forge that header.

For a local check with Node 22.19 or later, run `npm install` and `npm test` in this folder. Use `npm run dev` for a local D1 database and Worker.
