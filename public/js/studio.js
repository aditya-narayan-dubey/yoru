// Keep shelves separate from existing bookmarks and per-edition progress.
function stored(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function storeValue(key,value) {
  try { localStorage.setItem(key,JSON.stringify(value)); }
  catch { byId("saveNote").textContent="Storage unavailable. Changes last until reload."; }
}
const theme=byId("theme");
theme.value=stored("palette","Violet");
theme.onchange=()=>{
  document.documentElement.dataset.theme=theme.value;
  storeValue("palette",theme.value);
};
theme.onchange();

const reduced=matchMedia("(prefers-reduced-motion: reduce)");
let paused=reduced.matches;
function decorateHero(book,options) {
  const scene=byId("scene");
  scene.hidden=!book.cover;
  scene.onerror=()=>scene.hidden=true;
  if(book.cover) scene.src=book.cover;
  byId("chips").textContent=book.genres.slice(0,3).join("    /    ");
  const slides=byId("slides");
  slides.replaceChildren();
  slides.hidden=options.length<2;
  options.forEach((item,i)=>{
    const dot=document.createElement("button");
    dot.setAttribute("aria-label","Feature "+item.title);
    dot.setAttribute("aria-pressed",i===slide);
    dot.onclick=()=>{slide=i;spotlight();byId("slides").children[i].focus({preventScroll:true});};
    slides.append(dot);
  });
  const toggle=document.createElement("button");
  function label(){toggle.textContent=paused?"Play":"Pause";}
  label();
  toggle.onclick=()=>{paused=!paused;label();};
  slides.append(toggle);
  if(!reduced.matches) byId("hero").querySelector(".intro").animate(
    [{opacity:0,transform:"translateY(8px)"},{opacity:1,transform:"none"}],{duration:350});
}
spotlight();
loadTrending().then(offerPick);
setInterval(()=>{
  if(!paused && !document.hidden && !document.querySelector("dialog[open],#hero:hover,#hero:focus-within") && trending.length)
    byId("rotate").click();
},9000);

const collection=byId("collection");
const filterShelf=byId("filterShelf");
const shelves=stored("shelves",{});
const recentBooks=stored("recentBooks",[]);
let activeBook;
const keyFor=b=>String(b.shelfKey || b.dex || b.id);
const artFor=b=>b.cover || staffCovers[b.id];
function logReading(last) {
  const item={...activeBook,...last,shelfKey:activeBook ? keyFor(activeBook) : last.dex,cover:activeBook && artFor(activeBook),when:Date.now()};
  const index=recentBooks.findIndex(b=>b.dex===last.dex);
  if(index>=0) recentBooks.splice(index,1);
  recentBooks.unshift(item);
  recentBooks.length=Math.min(60,recentBooks.length);
  storeValue("recentBooks",recentBooks);
}
const previousEdition=stored("lastEdition",null);
if(!recentBooks.length && previousEdition?.dex) recentBooks.push(previousEdition);

function fillProfile(book) {
  activeBook=book;
  const key=keyFor(book);
  const jacket=byId("jacket");
  jacket.hidden=!artFor(book);
  jacket.onerror=()=>jacket.hidden=true;
  if(artFor(book)) jacket.src=artFor(book);
  const state=byId("state");
  const favorite=byId("favorite");
  state.value=shelves[key]?.state || "";
  let liked=!!shelves[key]?.liked;
  byId("saveNote").textContent="";
  function paint() {
    favorite.textContent=liked?"★ Favorite":"☆ Favorite";
    favorite.setAttribute("aria-pressed",liked);
  }
  function save() {
    if(state.value || liked) shelves[key]={book,state:state.value,liked};
    else delete shelves[key];
    byId("saveNote").textContent=shelves[key]?"Saved in Library":"Removed from shelves";
    storeValue("shelves",shelves);
    paint();
  }
  favorite.onclick=()=>{liked=!liked;save();};
  state.onchange=save;
  paint();
  details.scrollTop=0;
  document.title=book.title+" · Yoru";
  if(!location.hash.startsWith("#series/")) {
    history.pushState({book,fromYoru:true},"","#series/"+encodeURIComponent(key));
  }
}
details.addEventListener("close",()=>{
  document.title="Yoru";
  if(location.hash.startsWith("#series/")) {
    if(history.state?.fromYoru) history.back();
    else history.replaceState(null,"",location.pathname);
  }
  if(collection.open) drawCollection();
});
function routeSeries(){
  if(!location.hash.startsWith("#series/")){
    if(reader.open) reader.close();
    if(details.open) details.close();
    return;
  }
  const key=location.hash.slice(8);
  const book=history.state?.book || library.find(b=>keyFor(b)===key || staffCovers[b.id]?.split("/")[2]===key) || shelves[key]?.book || recentBooks.find(b=>b.dex===key) || (stored("watchList",{})[key] ? {id:key,dex:key,title:stored("watchList",{})[key].title,genres:[]} : null);
  if(book && !details.open) showDetails(book);
}
window.addEventListener("popstate",routeSeries);

for(const option of [...byId("state").options].slice(1)) filterShelf.add(option.cloneNode(true));
function drawCollection() {
  const historyMode=filterShelf.hidden;
  const filter=filterShelf.value;
  const grid=byId("myBooks");
  grid.replaceChildren();
  const entries=new Map();
  if(historyMode) {
    for(const book of recentBooks) entries.set(book.dex,book);
  } else {
    if(["Bookmarks","All saved"].includes(filter))
      for(const book of bookmarks) entries.set(keyFor(book),book);
    for(const entry of Object.values(shelves)) {
      if(filter==="All saved" || filter===entry.state || (filter==="Favorites" && entry.liked))
        entries.set(keyFor(entry.book),entry.book);
    }
  }
  if(!entries.size) grid.textContent=historyMode?"Open an online chapter to start your history.":"Choose a shelf or favorite a series from its details.";
  for(const [key,book] of entries) {
    const button=document.createElement("button");
    if(artFor(book)){
      const img=new Image();
      img.loading="lazy";
      img.alt="";
      img.onerror=()=>img.hidden=true;
      img.src=artFor(book);
      button.append(img);
    }
    const text=document.createElement("div");
    text.textContent=book.title;
    const line=document.createElement("p");
    const entry=shelves[key];
    line.textContent=historyMode ? "Ch. "+(book.number || "Extra")+" · Page "+book.page :
      (entry?.liked?"★ ":"")+(entry?.state || (entry?.liked?"Favorite":"Bookmark"));
    text.append(line);
    button.append(text);
    button.onclick=()=>showDetails(book);
    grid.append(button);
  }
}
function openCollection(historyMode) {
  byId("collectionTitle").textContent=historyMode?"Reading history":"My library";
  filterShelf.hidden=historyMode;
  filterShelf.selectedIndex=0;
  drawCollection();
  collection.showModal();
  collection.scrollTop=0;
}
byId("shelf").onclick=()=>openCollection(false);
byId("recent").onclick=()=>openCollection(true);
filterShelf.onchange=drawCollection;
byId("dismiss").onclick=()=>collection.close();

// A single recommendation on a fresh home visit. Never interrupt an active reader.
const hot=byId("hot");
let browsing=false;
for(const event of ["keydown","pointerdown","wheel","touchstart"]) {
  window.addEventListener(event,()=>{browsing=true;},{once:true,passive:true});
}
function offerPick() {
  const pick=trending[0];
  if(!pick) return;
  const rank=byId("rank").textContent;
  const tag=rank.startsWith("ADDED") ? "TRENDING NOW · #1" :
    rank.startsWith("OFFLINE") ? "STAFF PICK" : "MOST FOLLOWED · #1";
  byId("hotTag").textContent=tag;
  byId("hotTitle").textContent=pick.title;
  byId("hotMeta").textContent=pick.genres.slice(0,3).join(" · ");
  const cover=byId("hotCover");
  cover.onerror=()=>cover.hidden=true;
  cover.src=artFor(pick) || "night.svg";
  byId("openPick").onclick=()=>{hot.close();showDetails(pick);};
  byId("again").hidden=false;
  byId("again").onclick=()=>hot.showModal();
  if(location.hash || browsing || document.querySelector("dialog[open]") || scrollY>20) return;
  try { if(sessionStorage.getItem("pickSeen")) return; } catch {}
  hot.showModal();
  try { sessionStorage.setItem("pickSeen","1"); } catch {}
}
byId("skip").onclick=byId("laterPick").onclick=()=>hot.close();
hot.onclick=e=>{
  const r=hot.getBoundingClientRect();
  if(e.target===hot && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) hot.close();
};

async function rankings() {
  let rows;
  try {rows=(await getRows("popular")).map(series);}
  catch {
    rows=picks;
    byId("basis").textContent="OFFLINE · STAFF PICKS";
    byId("charts").querySelector("h2").textContent="Staff picks";
  }
  for(const [index,book] of rows.entries()){
    const row=document.createElement("button");
    const number=document.createElement("b");
    number.textContent=String(index+1).padStart(2,"0");
    const cover=new Image();
    cover.alt="";
    cover.loading="lazy";
    cover.onerror=()=>cover.hidden=true;
    cover.src=artFor(book)||"night.svg";
    const name=document.createElement("span");
    name.textContent=book.title;
    const genre=document.createElement("em");
    genre.textContent=book.genres.slice(0,2).join(" · ");
    name.append(genre);
    row.append(number,cover,name);
    row.onclick=()=>showDetails(book);
    byId("leaders").append(row);
  }
  byId("expand").hidden=rows.length<=7;
}
byId("expand").onclick=()=>{
  const more=byId("leaders").classList.toggle("expanded");
  byId("expand").textContent=more?"Show less":"Top 10";
  byId("expand").setAttribute("aria-expanded",more);
};
rankings();
byId("quick").onsubmit=e=>{
  e.preventDefault();
  savedOnly=false;
  kind="all";
  genre.value="";
  query.value=byId("quick").elements[0].value.trim();
  query.oninput();
  byId("discover").scrollIntoView();
  query.focus({preventScroll:true});
};

// Series metadata loads independently so chapters remain usable if ratings fail.
let profileRequest;
details.addEventListener("close",()=>profileRequest?.abort());

function suggest(book,links=[]) {
  const box=byId("related");
  box.replaceChildren();
  const seen=new Set([book.dex,book.id,staffCovers[book.id]?.split("/")[2]]);
  const rows=[];
  function add(item,reason) {
    if(seen.has(item.dex) || seen.has(item.id) || rows.length>=4) return;
    seen.add(item.dex);
    seen.add(item.id);
    rows.push({item,reason});
  }
  for(const link of links) {
    if(link.type!=="manga" || !link.attributes || !["safe","suggestive"].includes(link.attributes.contentRating)) continue;
    const match=library.find(b=>b.dex===link.id);
    const attr=link.attributes;
    const title=attr.title.en || attr.altTitles?.find(t=>t.en)?.en || Object.values(attr.title)[0];
    add(match || {id:link.id,dex:link.id,title,genres:attr.tags.filter(t=>t.attributes.group==="genre").map(t=>t.attributes.name.en)},(link.related||"related").replaceAll("_"," "));
  }
  const similar=catalog.map(item=>({item,shared:item.genres.filter(g=>book.genres.includes(g))}))
    .filter(entry=>entry.shared.length).sort((a,b)=>b.shared.length-a.shared.length);
  for(const {item,shared} of similar) {
    if(rows.length===4) break;
    add(item,"Similar · "+shared[0]);
  }
  byId("suggestions").hidden=!rows.length;
  for(const {item,reason} of rows) {
    const button=document.createElement("button");
    const meta=document.createElement("em");
    meta.textContent=reason;
    button.append(meta,item.title);
    button.onclick=()=>{
      history.replaceState({book:item,fromYoru:history.state?.fromYoru},"","#series/"+encodeURIComponent(keyFor(item)));
      showDetails(item);
    };
    box.append(button);
  }
}

function requestProfile(id,book) {
  profileRequest?.abort();
  const controller=profileRequest=new AbortController();
  const facts=byId("facts");
  facts.replaceChildren();
  suggest(book);
  if(!id) {
    facts.textContent="Select an edition for publication details.";
    return;
  }
  function field(label) {
    const group=document.createElement("div");
    const key=document.createElement("dt");
    const value=document.createElement("dd");
    key.textContent=label;
    value.textContent="…";
    group.append(key,value);
    facts.append(group);
    return value;
  }
  const author=field("Author");
  const artist=field("Artist");
  const status=field("Status");
  const year=field("Year");
  const finalNumber=field("Final chapter");
  const rating=field("MangaDex rating");
  async function fetchData(route) {
    const response=await fetch("/"+route+"?id="+encodeURIComponent(id),{signal:controller.signal});
    if(!response.ok) throw Error();
    return response.json();
  }
  fetchData("profile").then(({data})=>{
    if(controller.signal.aborted) return;
    const a=data.attributes;
    const names=role=>data.relationships.filter(r=>r.type===role).map(r=>r.attributes?.name).filter(Boolean).join(", ") || "Unknown";
    author.textContent=names("author");
    artist.textContent=names("artist");
    status.textContent=a.status || "Unknown";
    year.textContent=a.year || "Unknown";
    finalNumber.textContent=a.lastChapter ? "Ch. "+a.lastChapter : "Unlisted";
    byId("summary").textContent=(a.description?.en || book.summary || "").split(/\*\*Links:?\*\*/i)[0].trim();
    const info=series(data);
    byId("tags").textContent=info.genres.join(" · ");
    if(info.cover) {
      byId("jacket").hidden=false;
      byId("jacket").src=info.cover;
    }
    profiles.set(id,a);
    displayCoverage(id);
    alternateEditions(data,controller.signal);
    suggest(info,data.relationships);
  }).catch(()=>{
    if(!controller.signal.aborted) for(const cell of [author,artist,status,year,finalNumber]) cell.textContent="Unavailable";
  });
  fetchData("score").then(({statistics})=>{
    const score=statistics[id]?.rating?.average;
    if(!controller.signal.aborted) rating.textContent=score ? "★ "+score.toFixed(2)+" / 10" : "Unrated";
  }).catch(()=>{if(!controller.signal.aborted) rating.textContent="Unavailable";});
}
routeSeries();
