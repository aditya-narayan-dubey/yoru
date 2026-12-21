// Counts belong to one edition and one language. Never infer them from a cover.
const availability=new Map();
const summaries=new Map();
const profiles=new Map();
function cardStatus(book,card) {
  const id=book.dex || staffCovers[book.id]?.split("/")[2];
  if(!id) return;
  card.dataset.edition=id;
  const badge=document.createElement("small");
  badge.className="availability";
  badge.textContent=availability.get(id)||"";
  card.append(badge);
}
