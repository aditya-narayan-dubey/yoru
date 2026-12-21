// Find an element by its HTML id.
const byId = id => document.getElementById(id);
const reader = document.querySelector("dialog");
const captions = [
  "At midnight, the last train came back.",
  "In the window I saw myself, a hundred years older.",
  "By dawn, I knew why the seat beside me was empty."
];
let pages = ["night.svg", "window.svg", "dawn.svg"];
let position = 0;
let demo = true;

// Only the sample page number is saved between visits.
try {
  position = Number(localStorage.getItem("samplePage")) || 0;
  if (!pages[position]) position = 0;
} catch {}

function updateButton() {
  byId("read").textContent = position ? "Continue on page " + (position + 1) + " →" : "Start reading →";
}

function showPage(index) {
  if (!pages[index]) return;
  position = index;
  byId("page").src = pages[index];
  byId("page").alt = "Page " + (index + 1);
  byId("caption").textContent = demo ? captions[index] : "";
  byId("counter").textContent = (index + 1) + " / " + pages.length;
  byId("prev").disabled = index === 0;
  byId("next").textContent = index === pages.length - 1 ? "Finish ✓" : "Next →";
  if (demo) {
    try { localStorage.setItem("samplePage", index); } catch {}
  }
  updateButton();
}

function openReader() {
  showPage(position);
  reader.showModal();
}

byId("read").onclick = openReader;
byId("close").onclick = () => reader.close();
byId("prev").onclick = () => showPage(position - 1);
byId("next").onclick = () => {
  if (position + 1 < pages.length) showPage(position + 1);
  else {
    showPage(0);
    reader.close();
  }
};
reader.onkeydown = event => {
  if (event.key === "ArrowLeft") showPage(position - 1);
  if (event.key === "ArrowRight") showPage(position + 1);
};

updateButton();
