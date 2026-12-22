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
