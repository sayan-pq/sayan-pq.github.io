# Homepage views

For Cloudflare Workers Builds connected to the website repository, use the root directory `/`, leave the build command blank, and use `npx wrangler deploy`. The top-level `wrangler.jsonc` deploys only the counter. Wrangler provisions the D1 database for the `DB` binding, and the Worker creates the table on the first request. GitHub Pages continues to serve the website.

For a separate repository instead, use [Deploy to Cloudflare](https://deploy.workers.cloudflare.com/?url=https://github.com/sayan-pq/sayan-pq.github.io/tree/main/counter). This copies the `counter` folder and replaces the database ID in its template configuration. Choose only one deployment method.

Open the production `https://…workers.dev/` URL. An empty database should return `{"total":0,"countries":[]}`. Put this public URL in the homepage's `data-counter` attribute and publish the homepage. No API token belongs in the website. Clear the attribute to disable counting.

The Worker accepts a POST from the homepage origin for each page load. A GET reads the totals without changing them. D1 holds one aggregate per country or region, including an unknown bucket for unlocated requests. Reloads count again. Requests blocked by the browser are missing, and automated traffic can affect these public counts. The origin check restricts browser submissions, but clients can forge that header.

For a local check with Node 22.19 or later, run `npm install` and `npm test` in this folder. Use `npm run dev` for a local D1 database and Worker.
