# Dove Health Survey Portal & Super Admin dashboard

Lives inside the main website's Vite project, as its own page:

- `frontend/portal.html` → `src/portal/main.jsx` (this folder). Its own router, styles
  (`styles.css`, Tailwind scoped to this folder) and API client — the main website's code and CSS
  are never loaded on portal pages, and vice versa.
- Routes: `/survey` (choose a survey), `/survey/employee`, `/survey/client` (personal invitation
  links add `?invite=…`), `/survey/privacy`, `/admin/*` (Super Admin dashboard, sign-in required,
  loaded as a separate chunk).
- Netlify (`frontend/netlify.toml`) and the Vite dev/preview server serve `portal.html` for
  `/survey/*` and `/admin/*`. The API is reached at `/api/survey` on the same origin (Netlify's
  signed proxy to Render in production; the Vite dev proxy locally).

```bash
cd frontend
npm install
npm run dev      # http://localhost:5173/survey and /admin — /api/survey → API on :10000
                 # (another API address: DEV_API_PROXY=http://localhost:4000 npm run dev)
npm run build    # dist/index.html (website) + dist/portal.html (portal)
npm test         # includes lib/csv.test.js
```

API, setup, deployment and maintenance: **[`backend/survey/README.md`](../../../backend/survey/README.md)**.

Folders: `pages/` public survey pages · `admin/` dashboard · `components/` UI kit and logo ·
`charts/` hand-built SVG charts · `lib/` API client, CSV parser, formatting · `assets/` logos.
