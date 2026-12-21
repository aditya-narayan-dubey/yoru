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

