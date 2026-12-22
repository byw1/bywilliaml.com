# bywilliaml.com

An animated personal site and link-in-bio, live at **[bywilliaml.com](https://bywilliaml.com)**.

Built with Next.js 16 (App Router), React 19, Tailwind CSS v4, and framer-motion. Every page of the site proper is statically prerendered. The part that writes to a database — the booking system (`/meet`, `/admin`) — is the dynamic exception: it needs a database (Cloudflare D1) and a handful of environment variables, and the rest of the site builds and runs fine without them.

It's open source under the [MIT license](LICENSE): fork it, gut the content, and make it your own portfolio.

## What's inside

- **`/`** — the link hub: a draggable stack of 3-D hardcover books (real spines, page edges, perspective), a profile card, and a macOS-style dock with cosine magnification for socials.
- **`/about`** — a bio on a parchment scroll, a live 3-D miniature of the desk, tilt cards with a pointer-tracked spotlight, an auto-scrolling book carousel, and manila folders that hinge open on hover.
- **`/projects`** — side projects, behind the homepage's Projects card. Each has a story page at `/projects/<name>` with a short looping video, and live GitHub stars. `/builds` 301s here.
- **`/charades`** — the landing page for Charades: Make Your Own Decks (the iPhone party game, source at [byw1/Deckhead](https://github.com/byw1/Deckhead)). A 3-D Dex built from three.js primitives with real deck cards floating around him, a playable tilt demo, the deck wall and the app's own type and colours. `/charades/privacy` is the App Store privacy policy, and `/charades/decks` hands out the Claude skill and runs a deck maker that turns any AI's JSON into a QR code and a `.charades` file, entirely in the browser.
- **`/imposter`** — the landing page for Imposter, Charades' sibling (the hidden-word party game, source at [byw1/imposter](https://github.com/byw1/imposter)). Shade, the red sticker mascot drawn from the app's own face data, a playable pass-the-phone round (peek, clues, vote, the steal), the topic wall and the app's lime/red/blue palette. `/imposter/privacy` is the App Store privacy policy.
- **`/blackjack`** — a complete single-deck blackjack game on a 3D table: cards deal and flip, chips slide and stack. Rules live in `src/lib/blackjack`, drawing in `src/components/blackjack`.
- **`404`** — a playable 3D slot machine with a lever, turning drums and coins that pour out. Try any bad URL. `not-found.tsx` stays tiny because Next bundles its imports into every page; the machine loads through `src/components/slots/slot-loader.tsx`.
- **`/meet`** — a self-hosted Calendly. Public booking links (`/meet/personal`, `/meet/work`) that write to different calendars — Gmail and Zoho — while checking **all** connected calendars for conflicts, so the two can never collide. Every booking gets a Google Meet link, including the Zoho-hosted ones. See [`SCHEDULING.md`](SCHEDULING.md).
- **`/admin`** — Google sign-in behind an email allowlist; connect calendar accounts, choose which ones block time, and edit each link's hours.
- **`/blog`** — 301s to [the Substack](https://bywilliaml.substack.com/archive).

Sound effects are synthesised in `src/lib/sound.ts` (no audio files) and stay off until the visitor presses the toggle in the corner. Call `playSound('click')` from any component; it does nothing while sound is off.

Animation details worth stealing: the newer components (project cards, book carousel) write transforms to the DOM as CSS custom properties inside a single `requestAnimationFrame` — no React state on pointer move — and honor `prefers-reduced-motion`.

## Run it

```bash
npm ci        # install from the lockfile
npm run dev   # http://localhost:3000

npm run build # production build (static prerender, type-checked)
npm run start # serve the build
npm run lint  # eslint
npm test      # scheduling rules (node:test)
npm run preview # run the real Cloudflare Worker build locally
npm run migrate:local # create the local database tables (npm run migrate for production)
```

Node 22+. No secrets needed for the site itself; copy
`.env.example` to `.dev.vars` if you want `/meet` or `/admin` to run.

## Make it yours

All content is plain TypeScript data at the top of each page — there's no CMS to configure.

| Edit this | To change |
| --- | --- |
| `src/app/page.tsx` | The three link cards, social URLs, profile name/status |
| `src/app/layout.tsx` | Site title, description and fonts (`next/font`, served from this domain) |
| `src/app/**/opengraph-image.tsx`, `src/app/apple-icon.tsx` | Link previews and the iPhone home screen icon, drawn at build time |
| `src/app/sitemap.ts` | Pages listed for search engines; add new public pages here |
| `src/app/about/page.tsx` | Bio, infographic cards, books, folders |
| `src/lib/projects.ts` | The projects: cards, story pages and links. Videos and stills are in `public/projects/videos` |
| `src/components/charades/data.ts` | Charades links (GitHub, App Store once live), deck names and sample cards |
| `src/components/imposter/data.ts` | Imposter links (GitHub, App Store or TestFlight once there is one), topic names and sample words |
| `src/app/imposter/privacy/page.tsx` | The Imposter privacy policy; keep it in step with `PRIVACY.md` in byw1/imposter |
| `src/app/charades/privacy/page.tsx` | The Charades privacy policy; keep it in step with `PRIVACY.md` in byw1/Deckhead |
| `public/charades/charades-deck-maker.zip` | The Claude skill, zipped from `skill/charades-deck-maker` in byw1/Deckhead |
| `src/app/youtube-channels/page.tsx` | The channel list (avatars live in `public/youtube/`) |
| `src/app/videogames/page.tsx` | Cartridges, a console and a TV that plays the one you pick |
| `src/app/globals.css` | The black/white palette and shared animations |
| `/admin` (not a file) | Booking links, hours, and which calendars block time |
| `next.config.ts` | Redirects and the image-host allowlist (`remotePatterns`) — add your own image domains here |
| `src/app/favicon.ico` | The browser tab icon |

Reusable pieces live in `src/components/ui/` — `perspective-book`, `mac-os-dock`, `tilt-card`, `project-card`, `animated-folder` — each self-contained with typed props.

## Deploying

Production runs on Cloudflare Workers through the [OpenNext adapter](https://opennext.js.org/cloudflare); `DEPLOY.md` documents that setup. The database code in `src/lib/db.ts` talks to Cloudflare D1, so hosting `/meet`, `/admin` or `/date` elsewhere means swapping that file.

## Credits

Designed and built end-to-end with [Claude Code](https://claude.com/claude-code). MIT licensed — attribution appreciated, not required.
