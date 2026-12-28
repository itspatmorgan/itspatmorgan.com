---
name: publish-article
description: Brings one finished Unknown Arts essay from Patrick's Notion into the site's Writing section, with its art, and shows Patrick a preview. Use when Patrick asks to publish an essay on the site, or to change one that's already there.
---

# Publish an Essay

Start only when Patrick asks for that piece. To change an essay that's already
on the site, edit its file in `src/content/writing/` and skip to step 5.

1. **Read it.** Open the essay in Notion's Content database with the Notion
   connector. Take the finished text only: Notion pages can hold notes and
   earlier drafts too, so ask if it isn't clear which is final. If the issue is
   already out on Substack, compare the two, since last edits often happen
   there, and use what readers got.
2. **Gather its details:** title, one-line description, published date, its
   Substack address, and the theme that fits best (`agents/context/publishing.md`
   lists them). Use the Substack subtitle as the description. Without one,
   write a plain line and point it out to Patrick. Never guess the address: if
   the essay isn't on Substack yet, ask Patrick for it.
3. **Save the text and its pictures** to a folder outside the repository.
   Download pictures from Notion into it and point the text at the files. Give
   each picture alt text that says what it shows, and its caption as the
   picture's title: `![What it shows](file.png "Caption")`.
4. **Add it** with `pnpm essay` (`agents/context/publishing.md` has the command).
5. **Check it:** `pnpm test && pnpm check && pnpm build && pnpm check:site`, then
   read the page in light and dark and on a phone against the original.
6. **Open a pull request** and send Patrick the preview link. It goes live when
   Patrick says so.
7. **Once it's live,** set the piece's Stage to Published in Notion and fill in
   its Published link and Published date.
