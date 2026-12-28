---
name: bring-design-over
description: Brings a finished design from Patrick's studio to the live site, and proves that what arrived matches what Patrick approved there. Use when a change to the itspatmorgan.com prototype or to UADS should go live.
---

# Bring a Design Over

The design is already decided in the studio. This job moves it without changing
it. If something looks wrong here, fix it in the studio and bring it again.

1. **Check it's ready.** The change is merged to pm-studio's `main`, and Patrick
   approved how it looks. Ship only commits on `main`.
2. **Bring it:** `pnpm studio:pull`. It installs UADS and copies the pages from
   that one commit. Read the diff: `main` may hold other changes made since the
   last time, and Patrick should know about any that visitors would notice.
3. **Fit the site's own parts.** A new page needs an address in `src/pages/`,
   with its title, description and share card, and a line in
   `src/pages/sitemap.xml.ts`. A page that moved needs a redirect in
   `public/_redirects`. The files the pull leaves alone are listed at the top of
   `scripts/studio.mjs`: check they still match the prototype's versions.
4. **Run the checks:** `pnpm check && pnpm test && pnpm build && pnpm check:site`.
5. **Compare.** With `pnpm preview` running, make before and after sheets of the
   pages that changed, in light and dark, at desktop and phone widths:

   ```bash
   node scripts/review.mjs --pages /work,/design-studio --out <folder outside the repository>
   ```

   Look at every sheet. The "after" matches the prototype, and pages that
   weren't meant to change didn't. Try anything interactive, once with reduced
   motion.
6. **Open a pull request** and send Patrick the preview link, the sheets, and one
   or two lines on what visitors will notice. It goes live when Patrick says so.
   If the built pages are identical to the live ones, it can merge when checks
   pass.
