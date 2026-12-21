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

let books = picks;
let bookmarks = [];
let savedOnly = false;
let message = "Staff picks";
let request;
try {
  bookmarks = JSON.parse(localStorage.getItem("yoru-books") || "[]");
  if (!Array.isArray(bookmarks)) bookmarks = [];
} catch {}

const query = byId("query");
const genre = byId("genre");
const grid = byId("grid");

function renderBooks() {
  const source = savedOnly ? bookmarks : books;
  const previous = genre.value;
  const genres = new Set(source.flatMap(book => book.genres));
  genre.replaceChildren(new Option("All genres", ""));
  for (const name of [...genres].sort()) genre.add(new Option(name,name));
  if (genres.has(previous)) genre.value = previous;

  const term = query.value.trim().toLowerCase();
  const matches = source.filter(book =>
    (source === books && books !== picks || book.title.toLowerCase().includes(term)) &&
    (!genre.value || book.genres.includes(genre.value))
  );
  grid.replaceChildren();
  byId("saved").setAttribute("aria-pressed", savedOnly);
  byId("saved").textContent = savedOnly ? "← All titles" : "My bookmarks";
  byId("status").textContent = (savedOnly ? "Bookmarks" : message) + " · " +
    (matches.length || (savedOnly ? "No matches. Use ☆ to save a title." : "No matches. Try another title or genre."));
  matches.forEach(renderCard);
}

function renderCard(book) {
  const card = document.createElement("div");
  card.className = "card";
  const link = document.createElement("button");
  link.className = "seriesButton";
  link.onclick = () => showDetails(book);
  const art = document.createElement("span");
  art.className = "art";
  art.textContent = book.title;
  art.style.setProperty("--hue", book.id * 53 % 360);
  art.setAttribute("aria-hidden","true");
  const image = new Image();
  image.alt = "";
  image.onload = () => art.replaceChildren(image);
  if (book.cover) image.src = book.cover;
  link.append(art, book.title);
  const tags = document.createElement("p");
  tags.textContent = book.genres.slice(0,2).join(" · ");
  const star = document.createElement("button");
  const exists = bookmarks.some(item => item.id === book.id);
  star.textContent = exists ? "★" : "☆";
  star.setAttribute("aria-label",(exists ? "Remove " : "Save ") + book.title);
  star.onclick = () => {
    bookmarks = exists ? bookmarks.filter(item => item.id !== book.id) : [...bookmarks, book];
    renderBooks();
    try { localStorage.setItem("yoru-books", JSON.stringify(bookmarks)); }
    catch { byId("status").textContent = "Bookmarks only available until reload."; }
  };
  card.append(link, tags, star);
  grid.append(card);
}

genre.onchange = renderBooks;
query.oninput = () => {
  request?.abort();
  books = picks;
  message = "Staff picks";
  renderBooks();
};
byId("saved").onclick = () => {
  savedOnly = !savedOnly;
  query.value = genre.value = "";
  query.oninput();
};

// Only submitting the form sends the search term to Jikan.
document.querySelector("form").onsubmit = async event => {
  event.preventDefault();
  request?.abort();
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
    books = picks;
    message = "Online search unavailable. Showing matching staff picks";
  } finally {
    clearTimeout(timer);
  }
  renderBooks();
};
renderBooks();

const details = byId("details");
function showDetails(book) {
  prepareChapters(book);
  byId("series").textContent = book.title;
  byId("tags").textContent = book.genres.join(" · ");
  byId("summary").textContent = book.summary || (book.id === 11
    ? "Naruto Uzumaki wants to become Hokage and earn the respect of the village that shunned him. His first test is learning to work alongside Sasuke and Sakura."
    : "");
  details.showModal();
}
byId("back").onclick = () => details.close();
byId("import").onclick = () => {
  details.close();
  byId("files").click();
};
