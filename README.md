<a id="top"></a>
<p align="center">
  <img src="docs/brand/yoru.svg" width="100%" alt="YORU — One more chapter before dawn. A night train crosses a mountain valley under a crescent moon.">
</p>
<p align="center">
  <img src="docs/brand/node.svg" alt="Node.js 24">
  <img src="docs/brand/cloud.svg" alt="Supabase">
  <a href="https://yoru-beige.vercel.app"><img src="docs/brand/deploy.svg" alt="Deployed on Vercel"></a>
  <a href="https://github.com/aditya-narayan-dubey/yoru/tree/main"><img src="docs/brand/main.svg" alt="GitHub main branch"></a>
</p>
<p align="center">
  <a href="https://yoru-beige.vercel.app"><img src="docs/brand/open.svg" width="154" alt="Open Yoru"></a>
  <a href="https://github.com/aditya-narayan-dubey/yoru"><img src="docs/brand/repo.svg" width="140" alt="GitHub repository"></a>
</p>
<p align="center"><strong>The live reader requires authorized owner access.</strong><br>Explore the screenshots below or run your own copy locally.</p>

<p align="center">
  <a href="#showcase">Showcase</a> · <a href="#features">Features</a> · <a href="#architecture">Architecture</a> · <a href="#getting-started">Getting started</a> · <a href="#deployment">Deployment</a>
</p>

## About Yoru

You finish a chapter on your laptop. Later, on your phone, you remember the cover but forget the chapter number. **Yoru** keeps the series, edition and page together so you can open **Continue reading** and pick up where you stopped.

It’s a personal reader for manga, manhwa and manhua. Browse a catalog, follow English releases and keep your own archives alongside them. Your shelves and online progress can travel between devices signed in to the same server. Your imported books stay in the browser where you saved them.

## Showcase

[![Yoru in Crimson with a featured series, trending covers and the most-followed ranking](docs/screenshots/home.webp)](docs/screenshots/home.webp)

*The Crimson home screen pairs a rotating spotlight with MangaDex’s most-followed series. Select any screenshot to inspect it at full size.*

| Trending & releases | Discover |
| :--- | :--- |
| [![Trending covers and recent English chapters](docs/screenshots/trending.webp)](docs/screenshots/trending.webp) | [![Format tabs, title search and genre menu](docs/screenshots/discover.webp)](docs/screenshots/discover.webp) |
| Browse recent favorites and check new chapters. | Narrow the catalog by format, genre or title. |
| **Catalog** | **Series details** |
| [![Cover grid with bookmark stars](docs/screenshots/catalog.webp)](docs/screenshots/catalog.webp) | [![Berserk credits, synopsis, shelf controls and English chapter availability](docs/screenshots/series.webp)](docs/screenshots/series.webp) |
| Star a book without leaving the grid. | Check credits and availability before choosing an edition. |
| **Chapter browser** | **Reading insights** |
| [![Searchable chapter list with related editions](docs/screenshots/chapters.webp)](docs/screenshots/chapters.webp) | [![Seven-day reading chart, achievements and recommendations](docs/screenshots/insights.webp)](docs/screenshots/insights.webp) |
| Find a chapter by number or title. | See reading patterns and get suggestions from your shelves. |

### Mobile experience

<table>
<tr>
<td width="37%" align="center">
<img src="docs/screenshots/mobile-reader.webp" width="224" alt="The first page of Last Train to Dawn in Yoru’s single-page phone layout">
</td>
<td valign="middle">

**Last Train to Dawn**<br>
The bundled three-page story, captured in a 390 × 844 mobile viewport.

Switch between single pages, two-page spreads and continuous scrolling. Change direction for right-to-left reading or use the slider to jump to a page.

Install Yoru from a supported browser for a standalone window. The offline screen helps you reconnect. Opening the private library still requires a connection.

</td>
</tr>
</table>

## Features

| | What you can do |
| --- | --- |
| **Discovery** | Search titles and aliases locally, filter by genre or format, or search online through Jikan. Explore trending titles, rankings, related series and recent releases. |
| **Reader** | Zoom, enter fullscreen, use arrow keys and resume online chapters. Automatic chapter advance stops at numbering gaps. |
| **Library** | Bookmark titles, mark favorites and organize shelves from *Plan to read* to *Completed*. Revisit recent editions through History. |
| **Local reading** | Open JPG, PNG, WebP, CBZ, ZIP or PDF files. Save numbered image archives in IndexedDB or connect a local Komga library. |
| **Insights** | Track pages, active time, current and best streaks. Unlock achievements and get genre-based recommendations from bookmarks, shelves and history. |
| **Chapter alerts** | Choose **Watch chapters** on an edition. Yoru checks recent English releases every 15 minutes while visible. Device notifications are optional. There’s no background push when closed. |
| **Personal settings** | Choose Violet, Ocean, Crimson or AMOLED. Sync themes, preferences, activity, watch lists, shelves and online progress across signed-in devices. |

## Architecture

Each deployment serves the same browser interface. Choose one backend per installation. Local and cloud libraries have independent databases.

```mermaid
flowchart TD
    B["Browser · Yoru PWA"] <--> L["Local storage · preferences and progress"]
    B <--> I["IndexedDB · personal archives"]
    B --> J["Jikan · online title search"]
    B -->|Local| N["Node.js server"]
    B -->|Cloud| V["Vercel function"]
    N <--> S["SQLite · owner and library"]
    N --> K["Optional Komga on localhost"]
    V <--> A["Supabase Auth"]
    V <--> P["PostgreSQL · row-level security"]
    N --> E["MangaDex and publisher directories"]
    V --> E
    classDef yoru fill:#291b46,stroke:#bd97ff,color:#faf5ff
    class B,N,V yoru
```

### Technology

<p>
  <img src="docs/brand/js.svg" alt="JavaScript">
  <img src="docs/brand/pwa.svg" alt="Installable PWA">
  <img src="docs/brand/db.svg" alt="SQLite">
  <img src="docs/brand/cloud.svg" alt="Supabase">
</p>

| Layer | Implementation |
| --- | --- |
| Frontend | HTML, CSS, vanilla JavaScript, Web App Manifest, service worker and fflate |
| Backend | Node.js 24, HTTP, Fetch and a Vercel function |
| Database | SQLite locally, Supabase PostgreSQL in the cloud, IndexedDB in the browser |
| Authentication | Local scrypt password hashing and server sessions, or Supabase Auth |
| APIs | MangaDex, Jikan, Komga and publisher directory links |
| Deployment | Loopback Node server, optional Caddy reverse proxy, or Vercel with Supabase |
| Development | Git, npm, Node’s test runner and optional Playwright browser tests |

<details>
<summary><strong>Project structure</strong></summary>

```text
yoru/
├── public/
│   ├── index.html, login.html, offline.html
│   ├── js/                 Reader, library, sources and insights
│   ├── css/                Layout and themes
│   ├── data/               Bundled catalog
│   ├── images/             Icons and sample illustrations
│   ├── vendor/             fflate and its license
│   ├── manifest.webmanifest
│   └── sw.js               Public offline assets
├── server.mjs              Local entry point
├── server/                 Authentication, sync and provider adapters
├── api/index.js            Cloud entry point
├── deploy/                 SQL, migration and hosting guides
├── docs/                   Artwork, captures and local operations
├── tests/                  Local and cloud regression tests
├── package.json            Runtime and test commands
└── vercel.json             Function bundle and routing
```

The local server creates an ignored `private/` directory for runtime data.

</details>

## Getting started

Install **Git** and **Node.js 24.x** with npm. The local reader uses Node’s built-in modules and a bundled archive decoder. You can start it straight from a clone.

```sh
git clone https://github.com/aditya-narayan-dubey/yoru.git
cd yoru
npm start
```

1. Open [127.0.0.1:3210](http://127.0.0.1:3210) on the host computer. The server creates the SQLite database automatically. Local defaults need no environment variables.
2. Create the owner password on the first visit. Use at least 14 characters and save it in a password manager. Local accounts have no email recovery.
3. Scroll to **Last Train to Dawn** and choose **Start reading**, or use **Open pages** for your own files. Stop the server with `Ctrl+C`.

Run `npm test` from the repository root. The tests use temporary databases and simulated cloud responses. See the [local guide](docs/local.md) for browser tests, reading metrics, archive limits and backups.

## Deployment

| Mode | Setup |
| --- | --- |
| **Local** | Run `npm start`. Optional `YORU_PORT` and `YORU_DATA` control the port and SQLite directory. |
| **Private HTTPS** | Create the owner locally first. Configure `YORU_ORIGIN` and a restricted reverse proxy. See the [private hosting guide](docs/local.md) and [Caddy template](deploy/Caddyfile.example). |
| **Vercel + Supabase** | Create one confirmed owner, disable signups, run [cloud.sql](deploy/cloud.sql) and set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` and `YORU_EMAIL` in Vercel. Follow the [cloud guide](deploy/VERCEL.md) for setup and optional one-time progress transfer. |

### Security and privacy

- Serve the app through its backend. Static hosting alone skips the owner gate. The cloud login page is public and the reader requires the configured owner.
- Local sessions use HttpOnly cookies. The cloud function checks the Supabase user, and PostgreSQL row-level security limits access to the owner’s row.
- Keep credentials, databases, backups and personal manga out of Git. Sign-out leaves browser storage intact. Use a trusted browser profile and keep original files.
- The service worker caches public install assets and an offline page. It does not cache authenticated library responses or chapter pages.

### Content and external services

Catalog entries describe titles. Chapter coverage depends on the edition, language and provider. MangaDex supplies metadata and available pages. Online searches send the query to Jikan. VIZ, Tapas and Tappytoon links open publisher sites, where regional restrictions, payment or sign-in may apply.

Manga, artwork and trademarks belong to their respective rights holders. Use files and services you have permission to access. Yoru does not guarantee complete series or uninterrupted access.

## Roadmap

**Available today**

- [x] Multi-layout reading, local imports and personal shelves
- [x] Reading insights, recommendations and chapter alerts
- [x] Single-owner sync with local and cloud deployment options

**Ideas for future releases**

- [ ] Export shelves and reading history in a portable format
- [ ] Add per-series reading goals and monthly summaries
- [ ] Expand keyboard navigation and screen-reader regression tests

## What I learned

- **Chapter order matters.** Filtering a list changes its display order. Keeping the original chapter index lets the reader open the right entry and detect gaps.
- **Sync needs a reference point.** Comparing edits against the last synced snapshot helps preserve changes made on different devices.
- **Offline storage has boundaries.** IndexedDB can keep a personal archive on one device while the server syncs lightweight reading state.

## Author

**Aditya Dubey** · Creator of Yoru

<a href="https://github.com/aditya-narayan-dubey"><img src="docs/brand/profile.svg" width="178" alt="Aditya Dubey on GitHub"></a>

<sub>Technology marks via [Simple Icons](https://simpleicons.org/). Screenshots show the running application.</sub>

<img src="docs/brand/footer.svg" width="100%" alt="Built with passion by Aditya Dubey">

<p align="center"><a href="#top">↑ Back to top</a></p>
