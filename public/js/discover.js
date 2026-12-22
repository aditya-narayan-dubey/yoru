// Match covers by catalog ID so older bookmarks get them too.
const staffCovers = {
  "11": "/cover/a787b10a-02d0-46c0-8236-0d01d69ad4a3/a2b399c6-a938-4971-89f3-870b30038e5a.jpg",
  "13": "/cover/a1c7c817-4e59-43b7-9365-09675a149a6f/5d86f87d-c96b-492b-a184-1aa775b3a1a3.jpg",
  "1706": "/cover/1044287a-73df-48d0-b0b2-5327f32dd651/92e82cbb-de1e-47f0-a3ae-22f480a59994.jpg",
  "25": "/cover/dd8a907a-3850-4f95-ba03-ba201a8399e3/a9cd0207-1b86-4738-a2b5-3575c32d5315.jpg",
  "21": "/cover/75ee72ab-c6bf-4b87-badd-de839156934c/d6555598-8202-477d-acde-303202cb3475.jpg",
  "26": "/cover/db692d58-4b13-4174-ae8c-30c515c0689c/1d8757ea-411c-4045-96fc-79002c61af55.jpg",
  "44347": "/cover/d8a959f7-648e-4c8d-8f23-f1f3f8e129f3/27b3803c-8e9b-4094-bb09-597906541a15.jpg",
  "70345": "/cover/fffbfac3-b7ad-41ee-9581-b4d90ecec941/b6842627-f562-43e1-9f67-148abcf11310.jpg",
  "104": "/cover/58be6aa6-06cb-4ca5-bd20-f1392ce451fb/ff8d4f70-1797-4036-8241-c63b2237254e.jpg",
  "2": "/cover/801513ba-a712-498c-8f57-cae55b38cc92/81e1c82d-6672-400c-8c58-4ff9bfb89031.jpg"
};

// Each row contains a MyAnimeList ID, title, genres.
const picks = [
  [13, "One Piece", "Action,Adventure,Fantasy"],
  [11, "Naruto", "Action,Adventure,Fantasy"],
  [1706, "JoJo's Bizarre Adventure: Steel Ball Run", "Action,Adventure,Mystery"],
  [25, "Fullmetal Alchemist", "Action,Adventure,Fantasy"],
  [21, "Death Note", "Mystery,Supernatural,Thriller"],
  [26, "Hunter x Hunter", "Action,Adventure,Fantasy"],
  [44347, "One-Punch Man", "Action,Comedy"],
  [70345, "Grand Blue", "Comedy"],
  [104, "Yotsuba&!", "Comedy,Slice of Life"],
  [2, "Berserk", "Action,Drama,Fantasy"]
].map(([id,title,tags]) => ({
  id, title, genres: tags.split(","),
}));

const bundled = [...picks, ...catalog];
let library = bundled;
let kind = "all";
const formats = [...byId("formats").querySelectorAll("button")];
const labels = {all:"All titles",ja:"Manga",ko:"Manhwa",zh:"Manhua",new:"New arrivals"};
function inFormat(book, key) {
  return key==="all" || (key==="new" ? book.fresh : (book.lang || "ja")===key);
}
for(const button of formats) {
  button.onclick=()=>{
    kind=button.dataset.kind;
    savedOnly=false;
    query.value=genre.value="";
    query.oninput();
  };
}
const pageSize = 25;
let pageIndex = 0;
let books = library;
const catalogLabel = "Catalog";
const normalizeTitle = text => text.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu,"");
let bookmarks = [];
let savedOnly = false;
let message = catalogLabel;
let request;
try {
  bookmarks = JSON.parse(localStorage.getItem("yoru-books") || "[]");
  if (!Array.isArray(bookmarks)) bookmarks = [];
} catch {}

const query = byId("query");
const genre = byId("genre");
const grid = byId("grid");

function renderBooks() {
  const local = !savedOnly && books===library;
  const source = savedOnly ? bookmarks : local ? library.filter(b=>inFormat(b,kind)) : books;
  for(const button of formats) {
    const key=button.dataset.kind;
    button.setAttribute("aria-pressed", local && key===kind);
    const badge=document.createElement("span");
    badge.textContent=library.filter(b=>inFormat(b,key)).length.toLocaleString("en-US");
    button.replaceChildren(labels[key],badge);
  }
  const previous = genre.value;
  const genres = new Set(source.flatMap(book => book.genres));
  genre.replaceChildren(new Option("All genres", ""));
  for (const name of [...genres].sort()) genre.add(new Option(name,name));
  if (genres.has(previous)) genre.value = previous;

  const term = normalizeTitle(query.value);
  const matches = source.filter(book =>
    (source === books && books !== library || !term || [book.title,...(book.aliases || [])].some(name=>normalizeTitle(name).includes(term))) &&
    (!genre.value || book.genres.includes(genre.value))
  );
  grid.replaceChildren();
  byId("saved").setAttribute("aria-pressed", savedOnly);
  byId("saved").textContent = savedOnly ? "← All titles" : "My bookmarks";
  const count = Math.ceil(matches.length / pageSize);
  pageIndex = Math.max(0, Math.min(pageIndex, count - 1));
  const start = pageIndex * pageSize;
  const end = Math.min(start + pageSize, matches.length);
  const result = matches.length ? (start+1)+"–"+end+" of "+matches.length.toLocaleString("en-US")
    : savedOnly ? "No matches. Use ☆ to save a title." : "No matches. Try another title or genre.";
  byId("status").textContent = (savedOnly ? "Bookmarks" : local && message===catalogLabel ? labels[kind] : message) + " · " + result;
  byId("pager").hidden = count < 2;
  byId("earlier").disabled = pageIndex === 0;
  byId("later").disabled = pageIndex + 1 >= count;
  const select = byId("pageNumber");
  select.replaceChildren();
  for (let n=0; n<count; n++) select.add(new Option("Page "+(n+1)+" / "+count,n));
  select.value = pageIndex;
  matches.slice(start,end).forEach(book=>renderCard(book));
}

function renderCard(book, shelf=grid) {
  const card = document.createElement("div");
  card.className = "card";
  const link = document.createElement("button");
  link.className = "seriesButton";
  link.onclick = () => showDetails(book);
  const art = document.createElement("span");
  art.className = "art";
  art.textContent = book.title;
  art.style.setProperty("--hue", (parseInt(book.id,16)||5) * 53 % 360);
  art.setAttribute("aria-hidden","true");
  const image = new Image();
  image.alt = "";
  image.onload = () => art.replaceChildren(image);
  const fallback = staffCovers[book.id];
  if (book.cover || fallback) {
    image.loading = "lazy";
    image.onerror = () => {
      image.onerror = null;
      if (fallback && fallback !== book.cover) image.src = fallback;
      else art.replaceChildren(book.title);
    };
    image.src = book.cover || fallback;
    art.replaceChildren(image);
  }
  link.append(art, book.title);
  const tags = document.createElement("p");
  tags.textContent = book.genres.slice(0,2).join(" · ");
  const star = document.createElement("button");
  const exists = bookmarks.some(item => item.id === book.id);
  star.textContent = exists ? "★" : "☆";
  star.setAttribute("aria-label",(exists ? "Remove " : "Save ") + book.title);
  star.onclick = () => {
    bookmarks = exists ? bookmarks.filter(item => item.id !== book.id) : [...bookmarks, book];
    renderBooks(); document.dispatchEvent(new Event("stars"));
    try { localStorage.setItem("yoru-books", JSON.stringify(bookmarks)); }
    catch { byId("status").textContent = "Bookmarks only available until reload."; }
  };
  card.append(link, tags, star);
  cardStatus(book,card);
  shelf.append(card);
}

function turnCatalogPage(index) {
  pageIndex = index;
  renderBooks();
  byId("query").scrollIntoView({block:"start"});
  byId("grid").querySelector("button")?.focus({preventScroll:true});
}
byId("earlier").onclick = () => turnCatalogPage(pageIndex-1);
byId("later").onclick = () => turnCatalogPage(pageIndex+1);
byId("pageNumber").onchange = event => turnCatalogPage(Number(event.target.value));
genre.onchange = () => { pageIndex=0; renderBooks(); };
query.oninput = () => {
  pageIndex=0;
  request?.abort();
  books = library;
  message = catalogLabel;
  renderBooks();
};
byId("saved").onclick = () => {
  savedOnly = !savedOnly;
  query.value = genre.value = "";
  query.oninput();
};

// Only submitting the form sends the search term to Jikan.
byId("query").form.onsubmit = async event => {
  event.preventDefault();
  pageIndex=0;
  request?.abort();
  if(!query.value.trim()) { savedOnly=false; query.oninput(); return; }
  savedOnly = false;
  genre.value = "";
  const controller = request = new AbortController();
  const timer = setTimeout(() => controller.abort("timeout"), 10000);
  message = "Searching online…";
  renderBooks();
  const params = new URLSearchParams({type:"manga",sfw:"true",limit:"20"});
  if (query.value.trim()) params.set("q",query.value.trim());
  else params.set("order_by","popularity");
  try {
    const response = await fetch("https://api.jikan.moe/v4/manga?" + params, {signal:controller.signal});
    if (!response.ok) throw Error();
    const {data} = await response.json();
    books = data.map(item => ({
      summary:item.synopsis, id:item.mal_id, title:item.title_english || item.title,
      genres:item.genres.map(g => g.name), cover:item.images.jpg.image_url
    }));
    message = "Online results";
  } catch {
    if (controller.signal.aborted && controller.signal.reason !== "timeout") return;
    books = library;
    message = "Online search unavailable. Showing catalog matches";
  } finally {
    clearTimeout(timer);
  }
  renderBooks();
};
renderBooks();

const details = byId("details");
function showDetails(book) {
  if(details.open) history.replaceState({book,fromYoru:history.state?.fromYoru},"","#series/"+encodeURIComponent(keyFor(book)));
  prepareChapters(book);
  fillProfile(book);
  connectSources(book);
  byId("series").textContent = book.title;
  byId("tags").textContent = book.genres.join(" · ");
  byId("summary").textContent = book.summary || (book.id === 11
    ? "Naruto Uzumaki wants to become Hokage and earn the respect of the village that shunned him. His first test is learning to work alongside Sasuke and Sakura."
    : "");
  if(!details.open) details.showModal();
  document.dispatchEvent(new Event("series-open"));
}
byId("back").onclick = () => details.close();
byId("import").onclick = () => {
  details.close();
  byId("files").click();
};

// Fetch only catalog metadata. Existing cards and bookmarks keep their IDs.
let lastCheck=0;
async function syncCatalog() {
  let delay=60000;
  try {
    const response=await fetch("/updates");
    if(!response.ok) throw Error();
    const data=await response.json();
    if(data.busy) delay=4000;
    if(data.checked!==lastCheck || (!lastCheck && data.titles.length)) {
      const ids=new Set(bundled.flatMap(b=>[b.id,b.dex]));
      const names=new Set(bundled.map(b=>normalizeTitle(b.title)));
      const extra=[];
      for(const item of data.titles) {
        const name=normalizeTitle(item.title);
        if(ids.has(item.id)||ids.has(item.dex)||names.has(name)) continue;
        ids.add(item.id);
        ids.add(item.dex);
        names.add(name);
        extra.push({...item,fresh:true});
      }
      const local=books===library;
      library=[...bundled,...extra];
      if(local) books=library;
      lastCheck=data.checked;
      renderBooks();
    }
    byId("syncInfo").textContent=data.busy ? "Checking for new titles…" :
      (data.failed.length ? "Some sources unavailable · " : "")+"Last check "+new Date(data.checked).toLocaleTimeString()+" · Every 30 minutes";
  } catch {
    byId("syncInfo").textContent="Updates unavailable. Start node server.mjs to sync.";
  }
  setTimeout(syncCatalog,delay);
}
syncCatalog();
