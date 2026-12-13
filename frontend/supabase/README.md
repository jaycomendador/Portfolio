# Portfolio Supabase setup

The public portfolio reads its content from the `portfolio_content` table. The dashboard updates that same row through Supabase Auth; row-level security limits writes to `jcomendador120@gmail.com`. Existing project and certificate files remain in the frontend's public/assets folders.

## One-time setup

1. In Supabase, open **SQL Editor** and run [`migrations/20261209000000_portfolio_content.sql`](./migrations/20261209000000_portfolio_content.sql). It creates the table, installs public-read/admin-write policies, and seeds the current portfolio content.
2. Run [`migrations/20261213000000_portfolio_analytics.sql`](./migrations/20261213000000_portfolio_analytics.sql). It creates privacy-conscious view counts and admin-only analytics reporting.
3. In **Authentication → Users**, create or confirm the admin user `jcomendador120@gmail.com` and set its password. The dashboard uses Supabase password authentication.
4. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for the frontend in `frontend/.env.local` and in the hosting provider's frontend build environment. The URL must be a valid Supabase project URL such as `https://<project-ref>.supabase.co`. Vite also accepts `SUPABASE_URL` and `SUPABASE_ANON_KEY` as fallback names.
5. Restart the frontend dev server or redeploy, then open `/dashboard` and sign in.

Never put the Supabase service-role key in a `VITE_` variable or expose it to the browser. Image uploads are not enabled; editors use the existing public asset paths.

Analytics stores only event type, project ID (for project detail views), and timestamp. It does not store visitor names, email addresses, or IP addresses. The admin's own portfolio views are excluded when signed in.
