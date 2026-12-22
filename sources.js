const publisherKeys=new Map([
  [11,"naruto"],[13,"one-piece"],[12,"bleach"],[113138,"jujutsu-kaisen"],
  [116778,"chainsaw-man"],[75989,"my-hero-academia"],[44347,"one-punch-man"],
  [21,"death-note"],[26,"hunter-x-hunter"],[121496,"solo-leveling"],
  ["789642f8-ca89-4e4e-8f7b-eee4d17ea08b","demon-slayer-kimetsu-no-yaiba"]
]);
let selectedSource;
function connectSources(book) {
  const edition=book.dex || staffCovers[book.id]?.split("/")[2] || library.find(b=>b.id===book.id)?.dex || String(book.id);
  const match=library.find(b=>b.dex===edition);
  const key=publisherKeys.get(book.id) || publisherKeys.get(match?.id) ||
    publisherKeys.get(Number(Object.keys(staffCovers).find(k=>staffCovers[k].includes(edition)))) ||
    (edition==="6b1eb93e-473a-4ab3-9922-1a66d2a29a4a"?"naruto":null);
  selectedSource={edition,book};
}

function external(label,url) {
  const link=document.createElement("a");
  link.textContent=label+" ↗";
  link.href=url;
  link.target="_blank";
  link.rel="noopener noreferrer";
  return link;
}
