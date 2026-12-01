# Musica Admin import

Copy the `public/admin` directory into the existing `musica-web/public` folder. This adds independent static HTML pages; Vite copies public assets into dist at build time. Existing website routes and `/hotstuff` are unchanged.

- Review workspace: `/admin/index.html`
- Basic account portal: `/admin/accounts/index.html`

Before deployment, replace the placeholder publishable key in both `config.js` files with the real Supabase **publishable** key (not a service-role key). Verify the intended project URL. Add the exact HTTPS URLs above, with your deployment origin, to Supabase Auth redirect URLs. Configure Google web OAuth in Supabase; do not commit its secret. Verify admin-only RPC permissions and deployed migrations against your private app repository, then test sign-in and non-admin denial. Consider Cloudflare Access for an additional admin-only perimeter.

The original Python safety worker and database migrations are deliberately not included in this public frontend import; deploy them separately from a private repository if needed. No backend migrations are applied by this package. The original workspace has disconnected features; this import does not connect them.

Run `npm run build` in musica-web and verify both HTML files exist under dist/admin. Use the explicit index.html routes to avoid SPA fallback behavior.
