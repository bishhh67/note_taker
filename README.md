# note_taker

## Deployment wiring

The Vite frontend is deployed from `client/` to Vercel. Its API base is configurable with `VITE_API_BASE_URL`; for production, set it to `https://notetakerbackend.netlify.app` in the Vercel project settings and redeploy. The source has that URL as its fallback.

The Netlify site runs the API function in `netlify/functions/api.js`. It stores notes in Supabase using the REST API, so the Supabase service role key stays on Netlify and is never sent to browsers.

### One-time setup

1. Create a Supabase **project** inside the organization. An organization by itself does not include a database. In the project SQL editor, run [`supabase/schema.sql`](supabase/schema.sql).
2. In Supabase project settings, copy the Project URL and the `service_role` API key.
3. In Netlify site settings, add these environment variables for production and redeploy:
   - `SUPABASE_URL` — the Supabase Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` — the project's `service_role` key; keep this secret
   - `FRONTEND_URL` — `https://note-taker-amber.vercel.app`
4. Confirm the Netlify site's base directory is the repository root so it reads `netlify.toml`. Its configured build publishes the Vite build and deploys the API function.
5. In Vercel, set `VITE_API_BASE_URL` to `https://notetakerbackend.netlify.app` for Production, Preview, and Development as needed, then redeploy.

The API routes are `GET/POST /api/notes` and `PUT/DELETE /api/notes/:id`.
