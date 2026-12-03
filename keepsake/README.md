# Private gift

Run commands from the portfolio root. Local content and settings live in two Git-ignored locations.

- `.env.gift.local` contains `GIFT_PATH` (the chosen path with a leading slash), `GIFT_PASSWORD` and `GIFT_SECRET` (generate once with `openssl rand -hex 32`).
- `keepsake-private.local/letter.txt` contains the approved letter with a blank line between paragraphs.
- `keepsake-private.local/album.json` lists the photos in reading order. Each entry has `file` (a WebP filename in the same directory), `caption` and `alt`. Use `[]` to preview the letter before photos arrive.

An example album entry:

```json
[
  {
    "file": "01.webp",
    "caption": "Our first summer together.",
    "alt": "Two people seated beside a lake."
  }
]
```

## Preview

Run `pnpm dev` and append the private path to the local portfolio URL. The homepage and gift share the same local server. The gift also works with `pnpm preview` after a build. For a standalone loopback preview, run `pnpm preview:gift` and open the URL it prints. All three use the production password handler.

## Deploy to the existing Netlify site

Use a checkout with the private files present. Set `GIFT_PASSWORD` and `GIFT_SECRET` as environment variables for Netlify Functions on the existing site, including its draft deploy context. Open an authenticated Netlify CLI session and confirm the linked site with `netlify status`.

Load the private path into the build environment and build both the portfolio and the functions:

```sh
export GIFT_PATH="$(node --env-file=.env.gift.local -p 'process.env.GIFT_PATH')"
netlify deploy --build
```

Check that the resulting draft asks for the password, and that a fresh browser cannot open a photo URL from an unlocked session. From the same shell and checkout, `netlify deploy --build --prod` publishes the gift and portfolio together. Use the same private input files and settings for subsequent production deploys containing the gift. A clean checkout with no private settings builds the portfolio alone. For continuous deployment, supply the private content from your deployment secret store before running the build and set `GIFT_PATH` in the build environment.

The generated function entry points are under `keepsake-functions.local/`. The private files are bundled into the functions. The browser fetches each photo through the password-protected route.
