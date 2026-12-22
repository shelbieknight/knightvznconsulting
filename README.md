# knightvzn.ai

The live website for KnightVzn. Pushing to `main` deploys it through Cloudflare Pages.

- Pages: the `.html` files in this folder. `how-we-help.html` is served at `/how-we-help`.
- Styles, forms and page logic: `src/site/`
- Google Analytics, Clarity and cookie choices: `src/lib/analytics.ts`
- Images, font, downloads, sitemap, redirects: `public/`

Run `npm install`, then `npm run dev` to preview or `npm run build` to build.

The React files under `src/pages` and `src/components` are the previous site. Nothing loads them now.
