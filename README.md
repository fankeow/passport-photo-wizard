# The Passport Photo Maker

A free, browser-based passport photo tool. No backend, no API keys, no costs.

Background removal runs entirely in the user's browser using `@imgly/background-removal`. Photos never leave the device.

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:5173

## Deploy to Netlify (free)

### Option A: Drag and drop (fastest)

1. Run `npm install && npm run build` locally
2. Go to https://app.netlify.com/drop
3. Drag the `dist` folder onto the page
4. Done. You'll get a URL like `https://random-name.netlify.app`

### Option B: GitHub + Netlify (recommended for ongoing edits)

1. Create a new GitHub repo and push this entire folder
2. Go to https://app.netlify.com → Add new site → Import from Git
3. Connect your GitHub repo
4. Netlify will auto-detect the build settings from `netlify.toml`
5. Click Deploy

### Option C: Netlify CLI

```bash
npm install -g netlify-cli
netlify deploy --prod
```

## Connect your custom domain

1. In Netlify, go to Site settings → Domain management
2. Add custom domain (e.g. `passport.dannybunny.co`)
3. Follow DNS instructions

## Why the headers in netlify.toml matter

`@imgly/background-removal` uses SharedArrayBuffer for performance. Browsers only enable SharedArrayBuffer when the page is served with these two headers:

- `Cross-Origin-Opener-Policy: same-origin`
- `Cross-Origin-Embedder-Policy: require-corp`

Without them, the background removal will fall back to slower CPU-only mode (still works, just slower). Netlify applies these via `netlify.toml` automatically.

## Cost

Zero. Forever. No tokens, no API calls, no backend.

The ML model (~40MB) downloads to the user's browser on first use and caches there. Subsequent visits are instant.

## Files

- `src/App.jsx` — main React component
- `src/main.jsx` — React entry point
- `index.html` — HTML shell
- `package.json` — dependencies
- `vite.config.js` — Vite config (with COOP/COEP headers for local dev)
- `netlify.toml` — Netlify build config and headers

## Customising

- **Add countries**: edit `COUNTRY_SPECS` in `src/App.jsx`
- **Change colours/fonts**: search for `#F5F1EA` (background) or `EB Garamond` (font) in `src/App.jsx`
- **Change footer**: search for `© DannyBunny`

© DannyBunny · dannybunny.co
