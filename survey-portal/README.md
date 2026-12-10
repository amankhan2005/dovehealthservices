# Dove Health Feedback Portal — website & dashboard

The survey portal, served on the main website's domain (see `frontend/netlify.toml`):

- `/survey` — choose a survey
- `/survey/employee`, `/survey/client` — the surveys (personal invitation links add `?invite=…`)
- `/survey/privacy` — privacy notice
- `/admin` — Super Admin dashboard (sign-in required; loaded as a separate bundle)

Production builds use `base: /survey-app/` and are copied into the main website's build by its
Netlify build command; they are not deployed as a separate site.

The API lives in the existing `backend/` server under `/api/survey`. Full setup, configuration,
deployment and maintenance instructions: **[`backend/survey/README.md`](../backend/survey/README.md)**.

```bash
npm install
npm run dev      # http://localhost:5174/survey and /admin — /api is proxied to the API on :10000
                 # (another API address: DEV_API_PROXY=http://localhost:4000 npm run dev)
npm run build    # production build in dist/
npm test
```

Stack: React 19, React Router 7, Tailwind CSS 4, lucide-react. Charts are hand-built SVG
(no chart library). Visual tokens match the main website's Dove Health design system
(`src/styles.css`).
