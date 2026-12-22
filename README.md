# Yoru · Private reader

Run `node server.mjs` with Node 24 on the host and open http://127.0.0.1:3210. Create the single owner password on this trusted machine before starting a proxy. The first successful local setup claims the library. Use a password manager. There is no email recovery.

**Insights** shows the last seven days, active reading time, streaks, achievements, suggestions, sync status and chapter alerts. A loaded page counts once per reader opening when visible. Time is sampled every five seconds and pauses in hidden tabs or after 90 seconds without interaction. Streaks use each device's local calendar and allow today to be unfinished. PDF pages inside the browser viewer are not measured.

Choose **Watch chapters** on a matched edition. The reader checks up to 20 recent English releases per edition on opening, on returning after 15 minutes, and every 15 minutes while visible. In-app notices work without system permissions. Optional device alerts can display title and chapter on the lock screen. Closed browsers receive no background push.

### Project layout

| Path | Purpose |
| --- | --- |
| `server.mjs` | Node entry point and explicit browser asset routes |
| `public/` | HTML, service worker and install manifest |
| `public/js/`, `public/css/` | Reader features and themes |
| `public/data/`, `public/images/` | Catalog snapshot, sample illustrations and app icons |
| `public/vendor/` | Archive decoder and license |
| `server/` | Login, sync, provider adapters and catalog refresh |
| `tests/` | Node and browser regression tests |
| `deploy/` | Private host launcher and reverse proxy template |
| `private/` | Ignored local configuration, database and cache |

Run commands from the repository root. The server maps browser URLs to the folders above. Keep the service worker at the root URL.

### Optional cloud deployment

See [Vercel and Supabase](deploy/VERCEL.md) for the separate cloud function, owner setup and optional progress import. Local mode requires no Supabase credentials.

### Private deployment

- Run one Node instance. The app binds to loopback. Use a dedicated HTTPS origin behind a private VPN or a restricted reverse proxy that preserves Host. Serve only through Node. Never publish the project directory through a static server.
- After local setup and one successful sync, stop the local instance. `deploy/private-host.ps1` starts Node for the exact HTTPS origin supplied as its argument. Example invocation on the server is `./deploy/private-host.ps1 https://yoru.home.arpa`. Set private DNS for that name. Use the same storage directory for setup and deployment.
- The optional [Caddy template](deploy/Caddyfile.example) expects YORU_ORIGIN and YORU_BIND in the **proxy** process environment. Set them to the same HTTPS origin and the host's private VPN interface IP respectively. Restrict inbound 443 to authorized devices. Validate with `caddy validate --config deploy/Caddyfile.example --adapter caddyfile` before starting Caddy. The template uses a [private CA](https://caddyserver.com/docs/caddyfile/directives/tls) and [interface binding](https://caddyserver.com/docs/caddyfile/directives/bind). Trust only its public root certificate on your devices. Keep CA keys private.
- The SQLite database in `private/reader.sqlite` holds the salted password hash and synced data. YORU_DATA overrides the database directory only. Sessions expire after 12 hours or a restart. Stop the server before copying a protected backup. Restrict filesystem access to the service account. Use disk encryption on the host.
- The browser syncs shelves, stars, online chapter positions, history, theme, reader preferences, activity counters and watch lists at sign-in, during use and every 30 seconds while visible. Separate shelf entries merge. Concurrent edits to one item favor the last syncing device. Sync requests have a 4 MB limit. Check **Sync now** before changing hosts. Browser archives, local and Komga positions, and device notification permissions stay on the device. An origin change creates new browser storage.
- Signing out revokes the session and retains browser storage. Use a dedicated trusted browser profile. The installable web app caches the public icon assets, manifest and offline screen only. Reconnecting unlocks the private reader after authentication.
- Run `node --test tests/yoru.test.mjs` for server and logic checks. Set YORU_BROWSER_TEST to a Playwright module specifier to include headless Edge, for example `./private/browser-tools/node_modules/playwright/index.mjs`. YORU_CHANNEL can override the browser channel. Tests use temporary databases and simulated publisher feeds.

## Additional sources

Run node server.mjs and open http://127.0.0.1:3210. Official readers open only on click. VIZ index support covers Naruto, One Piece, Bleach, Jujutsu Kaisen, Chainsaw Man, Demon Slayer, My Hero Academia, One-Punch Man, Death Note and Hunter x Hunter. Solo Leveling has Tapas episode links from its public first listing page and a Tappytoon index. Episode numbers follow the directory and can differ from the viewer. The server caches public listings for one hour. Links can change. Access, prices, region restrictions and authentication are controlled by each publisher. These links do not supply pages to the built-in reader.

### Save a chapter on this device

Open a series, expand My chapters, enter the number, and select Add archive. Select one trusted CBZ or ZIP of images that you have permission to use. Repeat for additional chapters. Open the saved chapter from this section to use the reader. Reading progress is independent of MangaDex. Only adjacent local chapters advance automatically. These copies are stored in IndexedDB for this edition and browser profile. Keep the original files as clearing site data or eviction can remove saved copies. Remove deletes only the browser copy.

### Optional local Komga server

Only for users who already run Komga on this computer. Create private/komga.json in the project folder. Keep this file private and outside commits. Use a dedicated Komga account with access limited to the desired books. The example maps Solo Leveling to a series in your own Komga library.

```json
{
  "port": 25600,
  "apiKey": "YOUR_LOCAL_KOMGA_API_KEY",
  "series": {
    "32d76d19-8a05-4db0-9fc2-e0b0648fe9d0": "YOUR_KOMGA_SERIES_ID"
  }
}
```

The left key is the MangaDex edition UUID from the Yoru series URL or staffCovers cover path. The right value is the Komga series ID. Refresh the series to see Komga books. The adapter expects local HTTP on 127.0.0.1, X-API-Key authentication, and the v1 series books and book pages endpoints. The browser never receives the key. Local users of this server can read mapped titles. Do not expose this server on the public internet.
