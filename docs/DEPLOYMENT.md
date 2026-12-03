# Deployment

Target: **Cloudflare Workers static assets**, served at `roulette.robinsk8a.com`. The site is a static Vite build with no server code, so the "Worker" is only a name and a folder of files.

Uploading is done by hand in your Cloudflare account. This page records what the repo already contains and what to check.

## What the repo provides

| File | Purpose |
| --- | --- |
| `wrangler.jsonc` | Names the Worker (`frontend-roulette`) and points it at `./dist`. |
| `public/_headers` | Security headers and long-term caching. Vite copies it into `dist/`; Cloudflare reads it and does not serve it. |
| `public/favicon.svg` | A small roulette-wheel icon. |
| `index.html` | Title, description and a light and dark `theme-color`. |
| `.node-version` | Asks the build for Node 22. Vite 8 needs Node `^20.19.0 || >=22.12.0`. |
| `package.json` → `packageManager`, `engines` | Pins pnpm 12.15.0 and the Node range. `pnpm-lock.yaml` records the pinned pnpm, so `pnpm install --frozen-lockfile` works. |

The build is `pnpm build`, which type-checks and writes `dist/` (about 427 KB of JavaScript, 124 KB gzipped).

## Deploying

### From the command line

```bash
pnpm build
```

```bash
pnpm dlx wrangler login
```

```bash
pnpm dlx wrangler deploy
```

`wrangler` is run on demand and is not a project dependency. Run the build first, because `wrangler.jsonc` serves `./dist`.

### From Git (Workers Builds)

Connect the GitHub repository to the Worker in the dashboard (Workers & Pages → Settings → Builds), with:

| Setting | Value |
| --- | --- |
| Build command | `pnpm build` |
| Deploy command | `npx wrangler deploy` (the default) |

- The Worker name in the dashboard **must equal** `name` in `wrangler.jsonc` (`frontend-roulette`), or the build fails.
- There is no output-directory field: `assets.directory` in `wrangler.jsonc` decides it.
- Cloudflare's build image has not been checked against pnpm 12 here. If the install step fails, look at the build log first for the pnpm or Node version, and see the build-image page in the Cloudflare docs for how to override versions.

## Custom domain

Add `roulette.robinsk8a.com` under the Worker's Settings → Domains & Routes → Add → Custom Domain, or add a route to `wrangler.jsonc` and deploy:

```jsonc
"routes": [{ "pattern": "roulette.robinsk8a.com", "custom_domain": true }]
```

- The zone `robinsk8a.com` must be an **active Cloudflare zone** (its nameservers on Cloudflare). Workers custom domains do not work for zones whose DNS lives elsewhere. If it does not, use Cloudflare Pages instead, which accepts external DNS through a CNAME.
- The hostname must not already have a CNAME record. Cloudflare creates the DNS record and certificate itself.

## Headers

`public/_headers` sets, for every path:

| Header | Why |
| --- | --- |
| `Content-Security-Policy` | Scripts only from the site itself. Styles from the site and `fonts.googleapis.com`. Fonts from `fonts.gstatic.com`. No framing, no plugins, forms only to itself. |
| `X-Content-Type-Options: nosniff` | No MIME guessing. |
| `Referrer-Policy: strict-origin-when-cross-origin` | Seed links do not leak to other sites. |
| `Permissions-Policy` | Turns off camera, microphone, location, payment and USB. |

And `Cache-Control: public, max-age=31536000, immutable` on `/assets/*`, because Vite puts a content hash in every file name there. `index.html` keeps Cloudflare's default (revalidate on each load), so a new deploy shows up immediately.

**If you add an external resource** (analytics, another font host, an image CDN), add its origin to the matching Content-Security-Policy directive, or the browser will block it.

The policy was checked against the production build served with these exact headers: no violations while spinning, locking, typing a seed, loading both Google Fonts families, and exporting JSON and SVG. The clipboard button could not be confirmed to succeed in the embedded preview used for that check. Try it once on the live site.

## `not_found_handling`

`wrangler.jsonc` currently has `"not_found_handling": "single-page-application"`. That serves `index.html` for any unknown path. This app has **no client-side routes** (the URL is only `/` plus `?seed=` and `?lock=`), so the setting buys nothing. It also has a side effect: because the build uses relative asset URLs (`base: './'`), a deep unknown path such as `/foo/bar` loads `index.html` but looks for `/foo/assets/…`, which falls back to `index.html` again, so the visitor gets a blank page instead of a 404. Removing the line gives real 404s. Alternatively set `base: '/'` in `vite.config.ts` to make asset URLs absolute.

## After the first deploy

1. Open `https://roulette.robinsk8a.com/?seed=2026-11-28`. It must show "Tide House" (a fixed seed always gives the same brief).
2. Check the response headers in the browser's network panel (`content-security-policy`, and `cache-control` on a file under `/assets/`).
3. Spin, lock the palette, spin again, type a seed, and open the browser console: it should show no errors.
4. Use "Copy as Markdown", "Download JSON" and "Download SVG" once.
5. Confirm both fonts render (the typography section).

## Things to know

- **A new origin has its own `localStorage`.** The planned project log would not carry over from `localhost`. Use its JSON export and import to move entries.
- **Search engines may index the site.** For a private practice tool you may prefer `X-Robots-Tag: noindex` under `/*` in `public/_headers`.
- **Rollback:** older versions of the Worker are kept; roll back from the dashboard (Deployments) or with `pnpm dlx wrangler rollback`.
- **Data changes alter seeds.** A redeploy with edited datasets changes what old seed links show (see [DATA.md](DATA.md)). Copied Markdown is the permanent record.
