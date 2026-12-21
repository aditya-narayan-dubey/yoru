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

Run node server.mjs and open http://127.0.0.1:3210. Type to filter 1,500 catalog entries by title or alternate name. Search online requests up to 20 manga from Jikan, including cover URLs. This sends your query to Jikan and loads remote artwork from the image provider. Genre filters apply to the current list. Select a title for in-app details and local reading. Stars save bookmarks in this browser. Catalog entries do not include chapters.

Try editing the picks array in discover.js. Each row contains a MyAnimeList ID, title and comma-separated genres. renderBooks filters the list and renderCard creates each title button and star.

## Online chapters on Windows

Open the project folder in VS Code. In PowerShell run `node server.mjs` using Node 24 and visit http://127.0.0.1:3210 in your browser. Stop with Ctrl+C. Live Server supports local reading only.

Select Naruto → Naruto (Official Colored) → Chapter 1. For other titles use Find editions and check the edition name. English chapters come from MangaDex. Availability varies, some chapters may be missing and external-only listings are excluded. Next chapter advances through the loaded list, which can skip gaps. Load more to include later chapters. Reopen the edition to continue from a saved page in this browser. Load more again if your saved chapter is beyond the first batch.

The local server forwards catalog and chapter requests to MangaDex. The local server relays images from MangaDex for this reader. No chapter files are added to this repository. Review source terms and permissions before publishing a hosted version.

## Home and performance

Use Node 24 with `node server.mjs` and visit http://127.0.0.1:3210. The spotlight arrow cycles through featured series. Trending ranks safe-rated MangaDex entries added in the last 90 days by total followers. If unavailable, the label identifies all-time rankings or offline picks. Release rows open the series chapter list. These show up to six distinct series from the latest 30 safe-rated English entries with available pages. The open tab checks every 30 minutes or on Refresh. There is no background job when closed.

Continue reading opens the last edition. Select Continue in its chapter list to resume. Page images may be cached privately in the browser for five minutes. Up to two extra pages are fetched ahead in Single and Double modes unless the browser signals data saver mode. Cover images can be cached for one day. Local files still stay on your device.

## v0.5 reading controls

- Single shows one page. Double pairs the current page with the next. Use RTL to put the first page on the right and reverse the arrow keys and progress slider.
- Scroll stacks a chapter vertically. Enable Auto next chapter in an online chapter and scroll down once more at the bottom to open the next loaded chapter. The next available chapter can skip missing numbers. Leave this off to advance manually.
- Drag the page slider to jump. Use − and + for 50–250% zoom. Select the percentage to reset. Fullscreen appears in supported browsers.
- Reading mode, RTL and automatic advancement are saved in this browser. Online progress is kept per edition. The sample and local files also support all three layouts.
- Scroll uses lazy image loading. Single and Double request up to two upcoming pages unless the browser signals data saver mode. This may use extra bandwidth.

## Discover catalog

The first ten picks are followed by 1,490 entries from a MangaDex snapshot ordered by follower count. The source query selects Japanese originals with English translations listed and safe or suggestive ratings. Repeated IDs and matching normalized titles were filtered. Editions can still differ. This is a community popularity measure, not a worldwide sales ranking. The catalog is bundled and does not refresh with the release feed. Covers and chapters require internet and can change or be unavailable.

Type to filter the whole catalog locally. Use the bottom page selector to jump across 60 pages of 25 titles. Search online separately queries Jikan for titles outside the catalog. Clear the search field to return.
