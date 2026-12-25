# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
bun dev                          # Dev server (next dev)
bun run build                    # Production build (next build)
bun run check                    # tsc --noEmit
bun test src scripts             # Unit tests
bun scripts/import-posts.ts      # Copy the published .mdx posts into the database (skips posts already there)
```

## Architecture

Next.js 16 App Router site with React 19 and TypeScript. The site is a digital garden: every page is a note, and notes are linked to each other.

### Notes and Links

- Types: `src/lib/garden/types.ts`. A note is a `doc` (text), a `canvas` (free sheet of text, images, videos, links and files) or an `interest` (a note other notes gather around).
- There is one way to connect notes: the field under the title (`TieField`). Words in the text never create links. The weight of an interest is its number of links (`rankInterests()` in `src/lib/garden/links.ts`).
- An `interest` is shown to people as a tag (태그). Tags are flat, with no groups above them. Every note needs at least one tag before it can be published. `getTags()` orders them by number of notes, never by date.
- `scripts/tags.ts` gives each imported post three tags, all words the post itself uses (`scripts/tags.test.ts` checks this), and says which posts stay private. The import script reads it, not the `tags` in the frontmatter.
- New notes are private. `toPublicGarden()` decides what visitors see: published notes and the interests those notes use. A file opens to visitors only while a published note uses it.
- Routes: `/` (tags in a sidebar, the notes of the chosen one, `/?tag=<id>`), `/notes/[id]`, `/graph`, `/stats` (owner only). `/posts/[category]/[slug]` redirects old blog addresses to `/notes/[slug]`.
- `src/content/markdown-pages/` holds the original posts. The site does not read them; `scripts/import-posts.ts` copied them into the database, where they have the `mdx` format and can use the components in `src/mdx-components.tsx`. Notes written on the site use the `md` format.

### Storage

- Server code: `src/lib/server/garden/`. API routes: `src/app/api/`.
- Database: Postgres (Neon) when `DATABASE_URL` is set. Without it, development uses PGlite in `.garden/database`, which only one process can open: stop the dev server before running the import script. Tables are created on first use (`repository.ts`).
- Files: Cloudflare R2 when `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` are set, otherwise `.garden/files` in development. The browser uploads straight to R2 through a signed address, so the bucket needs a CORS rule that allows `PUT` from the site.
- Production needs all of the variables above.
- The Neon project is `digital-garden` in Singapore, linked through `neon.ts` and `.neon`. `vercel.json` runs the server in the same region. `.env` holds the production database and bucket, so **the dev server also writes to the live garden**. For throwaway work, run it with `DATABASE_URL` and the `R2_*` variables empty, which falls back to `.garden`.

### Visit Statistics

- `VisitReporter` is rendered for visitors only and posts each opened page to `/api/visits`. The `visits` table has one row per person, page and day (Korean time), so opening a page again does not count.
- Never store the IP address. `readVisitor()` in `visits.ts` turns it into a hash that changes every day, and keeps only the country, the referring site's name, the device kind and the browser.
- Development always counts as the owner, so nothing is recorded there.

### Canvas

- While an item or the sheet moves, `CanvasSheet` writes to the DOM directly and React does not render. The note changes once, when the pointer is released. Keep it that way: rendering on every pointer move made the canvas lag.

### Comments

- Comments are discussions of the GitHub repository `movie42/hyunsu`, shown by Giscus (`Comments.tsx`). `getThread()` in `src/lib/garden/comments.ts` picks the discussion: six posts keep the one titled with their old address, every other note uses `notes/<id>`.
- Private notes and interests have no comments, because a discussion is public.

### Graph

- The graph is drawn on one `<canvas>` (`drawGraph.ts`). Positions, view and fading live in refs, so moving, zooming and dragging never render React. Names are drawn once into small images and reused; drawing text at a new size on every frame made zooming slow.
- The drawing has no elements to focus. A visually hidden list of buttons in `GardenGraph` serves keyboards and screen readers.

### Sign-in

- Only the GitHub account in `OWNER_LOGIN` (`owner.ts`) can write. Sign in at `/api/login`. Development needs no sign-in.
- It uses the GitHub App made for the former Keystatic editor, so the keys keep their names: `KEYSTATIC_GITHUB_CLIENT_ID`, `KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET`. The app must list `<site>/api/login/callback` as a callback URL.
- Every write route must call `canWrite()` first.

### Footnotes

- `<Footnote note="...">anchor text</Footnote>` in an `mdx` note is turned into a GFM footnote at build time by `src/lib/server/remark-footnote.ts`.

### Styling

- Tailwind CSS 4 with `@tailwindcss/typography`; global styles in `src/app/globals.css`.
- Do not write Tailwind utilities inline in component markup (`class="..."`). Use a per-component `*.module.css` and reference meaningful class names only, so styles stay easy to debug and maintain.

- The site is black on white with one color, the deep dark green `#004d36`, and light tints of it (`--color-*` tokens in `globals.css`). Orange marks only canvases in the graph. Do not use blue, gray, pink or purple: the owner rejected them. Show the active item of a menu by its text color, never by a background. Hover also changes only the text color, to the lighter `--color-hover`. Do not draw outlines around buttons and inputs. Code blocks are white with a black outline, and their variables, functions and types keep the owner's VS Code colors (`src/lib/server/codeTheme.ts`).

### Components

Garden screens are in `src/components/garden/`. The other components in `src/components/` are used inside imported posts. Each has its own `*.module.css`.

### Aliases

- `@/*` → `src/*`

### Deployment

Vercel. Every page is rendered per request, because what it shows depends on who is looking.

## Planning Rules

Use `/task-plan` for work that needs a structured plan: new features, refactors, bug-fix strategies, architecture changes.

- Do not create ad-hoc plan documents; follow the task-plan workflow.
- Do not implement right after writing a plan; start once the user has reviewed and approved it.
- Use the `/implement` workflow for plan-based implementation.
