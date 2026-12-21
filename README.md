# Yoru

A personal image reader built with plain HTML, CSS and JavaScript.

## First run

1. Download the ZIP and extract it. Keep all files together.
2. Double-click index.html and choose **Start reading**.
3. Use the arrow keys or buttons. Close the reader to pause. Finish resets the sample.
4. Choose **Open pages** and select several JPG, PNG or WebP files together. Page 2 sorts before page 10. Reload to return to the sample.

The app has no upload endpoint. Keep personal files outside the repository. Local selections last until reload. The sample uses browser storage where available, which can vary for local files.

## First coding lesson

Open the extracted folder in VS Code. Try one edit at a time, save, then refresh the browser.

- **HTML** defines the content. In index.html change the words inside the h1 element. The br tag starts a new line.
- **CSS** controls appearance. In style.css change --accent from #a855f7 to #89dfbe.
- **JavaScript** responds to actions. In reader.js find the Next button handler. It calls showPage(position + 1). The first page has index 0, so the counter adds 1 for display. Try changing the first caption.

The three SVG files are original sample illustrations.

## Roadmap

Persistent personal library, scheduled release checks from permitted feeds. This version has no account system or automatic chapter downloads.

## Discover

Run node server.mjs and open http://127.0.0.1:3210. Type to filter 2,500 bundled entries and synced additions by title or alternate name. Search online requests up to 20 manga from Jikan, including cover URLs. This sends your query to Jikan and loads remote artwork from the image provider. Genre filters apply to the current list. Select a title for in-app details and local reading. Stars save bookmarks in this browser. Catalog entries do not include chapters.

Try editing the picks array in discover.js. Each row contains a MyAnimeList ID, title and comma-separated genres. renderBooks filters the list and renderCard creates each title button and star.

## Online chapters on Windows

Open the project folder in VS Code. In PowerShell run `node server.mjs` using Node 24 and visit http://127.0.0.1:3210 in your browser. Stop with Ctrl+C. Live Server supports local reading only.

Select Naruto → Chapter 1. For other titles use Find editions and check the edition name. English chapters come from MangaDex. Availability varies, some chapters may be missing and external-only listings appear separately. Next chapter stops at numbering gaps. Load more to include later chapters. Reopen the edition to continue from a saved page in this browser. Load more again if your saved chapter is beyond the first batch.

The local server forwards catalog and chapter requests to MangaDex. The local server relays images from MangaDex for this reader. No chapter files are added to this repository. Review source terms and permissions before publishing a hosted version.

## Home and performance

Use Node 24 with `node server.mjs` and visit http://127.0.0.1:3210. The spotlight arrow cycles through featured series. Trending ranks safe-rated MangaDex entries added in the last 90 days by total followers. If unavailable, the label identifies all-time rankings or offline picks. Release rows open the series chapter list. These show up to six distinct series from the latest 30 safe-rated English entries with available pages. The open tab checks every 30 minutes or on Refresh. There is no background job when closed.

Continue reading opens the last edition. Select Continue in its chapter list to resume. Page images may be cached privately in the browser for five minutes. Up to two extra pages are fetched ahead in Single and Double modes unless the browser signals data saver mode. Cover images can be cached for one day. Local files still stay on your device.

## v0.5 reading controls

- Single shows one page. Double pairs the current page with the next. Use RTL to put the first page on the right and reverse the arrow keys and progress slider.
- Scroll stacks a chapter vertically. Enable Auto next chapter in an online chapter and scroll down once more at the bottom to open the next loaded chapter. Numbering gaps return you to the list. Leave this off to advance manually.
- Drag the page slider to jump. Use − and + for 50–250% zoom. Select the percentage to reset. Fullscreen appears in supported browsers.
- Reading mode, RTL and automatic advancement are saved in this browser. Online progress is kept per edition. The sample and local files also support all three layouts.
- Scroll uses lazy image loading. Single and Double request up to two upcoming pages unless the browser signals data saver mode. This may use extra bandwidth.

## Discover catalog

The first ten picks are followed by 1,490 manga, 500 manhwa and 500 manhua entries from a MangaDex snapshot ordered by follower count. The source query selects Japanese, Korean and Chinese originals with English translations listed and safe or suggestive ratings. Repeated IDs and matching normalized titles were filtered. Editions can still differ. This is a community popularity measure, not a worldwide sales ranking. The catalog is bundled and does not refresh with the release feed. Covers and chapters require internet and can change or be unavailable.

Type to filter the whole catalog locally. Use the bottom page selector to jump across pages of 25 titles. Search online separately queries Jikan for titles outside the catalog. Clear the search field to return.

## Catalog updates

Discover groups series by original language. Manga uses Japanese, Manhwa uses Korean and Manhua uses Chinese. Select All titles for a combined local search. Selecting a tab clears the previous search and genre. Search online is a separate Jikan search.

At startup and every 30 minutes while Node runs, updates.mjs requests the newest 50 MangaDex listings for each of ja, ko, zh and zh-hk with English translations listed and safe or suggestive ratings. It stores metadata in private/titles.json, ignored by Git. New arrivals collects additions beyond the bundled catalog, newest first. The browser checks the local server once a minute. The saved list survives restarts. Updates can miss listings between checks or during outages. Chapter availability varies.

## v0.7 library and themes

Choose Violet, Ocean, Crimson or AMOLED in the sticky header. The spotlight cycles every nine seconds and pauses on hover or keyboard focus. Use Play or Pause to control it. Reduced motion starts paused.

Open a series to choose a shelf or mark a favorite. Library also includes the existing star bookmarks. History keeps the most recent page for up to 60 online editions. Open an entry and select Continue in the chapter list. Older versions stored only the last edition for this list, so earlier sessions are not reconstructed.

Shelves, reader progress, history and theme are local to the same browser profile and origin. Clearing site data removes them. Series links use the URL fragment. Entries outside the bundled catalog may require the same browser history to reopen.

## Homepage spotlight

A fresh home visit shows one recommendation per tab session. The default pick leads the safe-rated MangaDex follower chart for series added in the last 90 days. If that feed fails, the label identifies an all-time or staff pick. Direct series links and visits where you start interacting before the data arrives skip the popup.

Press Escape, click outside, or select Maybe later to dismiss. Use Show featured pick under Ranking to reopen it. Rankings show seven all-time picks by default and expand to ten. On narrow screens the chart follows the trending covers. Desktop quick search filters the local catalog by title.

## Series information

Open a title or choose a MangaDex edition to see its author, artist, year, publication status, final chapter number and community average where available. The final chapter number is publisher metadata as recorded on MangaDex. Gaps, extras and different editions mean it can differ from the count of readable English chapters in the loaded list.

Search loaded English chapters by exact number or part of the chapter title. Use Load more chapters to include further results. Highest first changes the displayed order only. Reader navigation stays in ascending order. Related entries use MangaDex relationships. Suggestions marked Similar share genres with the selected title.

## Chapter availability

Open a series to check its English edition. Counts are based on non-external MangaDex entries with listed pages, deduplicated by chapter number. Card badges appear after checking an edition during this visit. Complete means that whole numbers from 1 to the reported final chapter appear in the loaded feed for a completed edition. Missing ranges use that same numbering convention. Individual image servers may still fail. Load more before relying on a partial feed.

When MangaDex identifies colored or monochrome counterparts, Yoru checks their first feed page. Search other editions also returns title matches, which may include unrelated works. External chapter links open only when selected. The provider controls availability, subscriptions and region restrictions.

Open pages accepts one trusted CBZ or ZIP containing JPG, PNG or WebP images (up to 1,000 images and 250 MiB compressed or expanded). Browser extraction uses fflate 0.8.2, distributed with fflate-LICENSE.txt. PDFs open with your browser's built-in PDF viewer if enabled. Imports stay local and do not fill online chapter gaps or persist across reloads.
