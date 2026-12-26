# Deployment

How the site is built, previewed and published, and how dependencies and
automation stay safe. Checks and commands are in `AGENTS.md`.

## Build and hosting

Pushes to `main`, manual dispatches and a daily schedule trigger
`.github/workflows/deploy.yml`. The daily run refreshes numbers the build reads
from GitHub: the /design-studio header's star count, fetched with the workflow's
own token. If GitHub doesn't answer, the page builds without the number.
Design Studio's `Publish release` workflow dispatches
`.github/workflows/design-studio-release.yml` with the version it released: that
workflow points the install prompts in `src/data/design-studio-agent.txt`,
`src/site/_data/agent-guide.ts` and `src/site/_data/design-studio.ts` at the release,
runs the checks and build, commits to `main` without a pull request (Patrick's
choice), and dispatches Deploy. The Studio repository owns the `WEBSITE_DEPLOY_TOKEN` secret: a fine-grained
token with Actions read/write access to this website repository only.

The workflow builds Astro with its declared pnpm version. These build steps live in
`.github/actions/build-site/`, shared by production and previews. The output is
deployed to the `itspatmorgan` Cloudflare Worker (static assets only, configured in
`wrangler.jsonc`), which serves itspatmorgan.com and www as custom domains. Never
rename the Worker: deploys and preview links depend on its name.

The site used to publish a sample Design Studio at `/design-studio-demo/`. Patrick's
own studio replaced it, and `public/_redirects` sends its addresses, and those of
`/design-studio-starter`, there. Design Studio's `Publish demo` workflow may still
dispatch Deploy, which only rebuilds the site.

Pull requests from this repository run `.github/workflows/preview.yml`: the same
build, then `wrangler versions upload --preview-alias pr-<number>`, which leaves
production untouched and comments a stable `pr-<number>-itspatmorgan.<subdomain>.workers.dev`
link on the PR. Both workflows use the `CLOUDFLARE_API_TOKEN` and
`CLOUDFLARE_ACCOUNT_ID` repository secrets. Dependabot and fork PRs are built
and checked but get no preview link. The preview build is a pull request's only
build: `.github/workflows/checks.yml` runs the audit, script tests and type check
without building. Every build ends with `pnpm check:site`, which fails on broken
local links and pages missing a title, description or share image.

Cloudflare Web Analytics runs with automatic setup on the itspatmorgan.com zone:
Cloudflare injects its cookieless beacon at the edge, so the site has no analytics
code. Don't add a manual beacon snippet, which would count visits twice.

Cloudflare serves the root `404.html` for missing routes (`not_found_handling: "404-page"`)
with HTTP 404.

## Dependencies

- Keep the portfolio lockfile committed and install with `pnpm install --frozen-lockfile`.
- Run `pnpm audit` when updating dependencies. PR checks, scheduled checks, and
  deployment block high and critical advisories with `pnpm audit --audit-level=high`.
  Registry errors must fail the check rather than silently skip the audit.
- Dependabot proposes weekly npm and GitHub Actions updates. Review and validate
  these changes before merging; dependency updates are not automatically merged.
- Do not force incompatible transitive dependency versions solely to clear audit counts.

## Advisory triage

Reviewed October 23, 2026: the refreshed lockfile has one low-severity advisory,
[GHSA-g7r4-m6w7-qqqr](https://github.com/advisories/GHSA-g7r4-m6w7-qqqr),
in esbuild 0.27.3 through Vite. It concerns esbuild's development server on Windows;
the published portfolio contains static files and runs no esbuild server. Local
macOS development and Ubuntu CI do not meet its platform condition. The fix is
esbuild 0.28.1; retain Vite's compatible dependency range until upstream adopts it.
Do not expose a development server to untrusted networks. Reassess this entry when
updating Astro/Vite or changing development platforms. No advisory is hidden from
the audit output.

## GitHub Actions

- Pin actions to verified full commit SHAs, with version comments for review.
- Keep build and PR jobs read-only and disable persisted checkout credentials.
- Workflows default to `contents: read`; only the preview job may comment on pull requests (`pull-requests: write`).
- Only the Design Studio release job may write: it commits the install prompts to `main`
  (`contents: write`) and starts Deploy (`actions: write`), passing its token to that one push.

Dependabot alerts, automatic security updates, secret scanning, and secret push
protection are repository settings rather than files in this checkout. Keep them
enabled. Recheck these settings after moving or recreating the repository.
