const naruto = {...picks.find(b=>b.id===11),
  cover:"/cover/a787b10a-02d0-46c0-8236-0d01d69ad4a3/a2b399c6-a938-4971-89f3-870b30038e5a.jpg",
  summary:"A young ninja with a dangerous secret sets his sights on becoming the leader of the village that shunned him."};
let trending = [];
let slide = 0;

function series(item) {
  const a=item.attributes;
  const title=a.title.en || a.altTitles?.find(t=>t.en)?.en || Object.values(a.title)[0];
  const cover=item.relationships?.find(r=>r.type==="cover_art")?.attributes?.fileName;
  return {title, id:item.id, dex:item.id, summary:a.description?.en?.slice(0,1200),
    genres:(a.tags||[]).filter(t=>t.attributes.group==="genre").map(t=>t.attributes.name.en),
    cover:cover && "/cover/"+item.id+"/"+cover};
}

function spotlight() {
  const options=[naruto,...trending.slice(0,4)];
  const book=options[slide%options.length];
  decorateHero(book,options);
  byId("label").textContent="SPOTLIGHT  /  0"+(slide+1);
  byId("featured").textContent=book.title;
  byId("pitch").textContent=book.summary || book.genres.join(" · ");
  byId("poster").onerror=()=>byId("poster").hidden=true;
  byId("poster").hidden=!book.cover;
  if(book.cover) byId("poster").src=book.cover;
  byId("browse").onclick=()=>showDetails(book);
  byId("rotate").hidden=options.length<2;
  byId("rotate").onclick=()=>{slide=(slide+1)%options.length;spotlight();};
}

async function getRows(route) {
  const res=await fetch("/"+route,{signal:AbortSignal.timeout(18000)});
  if(!res.ok) throw Error();
  const {data}=await res.json();
  if(!data?.length) throw Error();
  return data;
}
function paintRail() {
  byId("trends").replaceChildren();
  trending.forEach(book=>renderCard(book,byId("trends")));
}
document.addEventListener("stars",paintRail);
async function loadTrending() {
  try {
    trending=(await getRows("trending")).map(series);
    byId("rank").textContent="ADDED IN 90 DAYS · MOST FOLLOWED";
  } catch {
    try {
      trending=(await getRows("popular")).map(series);
      byId("rank").textContent="MOST FOLLOWED · ALL TIME";
    } catch {
      byId("rank").textContent="OFFLINE · STAFF PICKS";
      trending=[naruto,...picks.filter(b=>b.id!==11)];
    }
  }
  paintRail();
  spotlight();
}

async function latest() {
  const button=byId("refresh");
  if(button.disabled) return;
  button.disabled=true;
  byId("stamp").textContent="Checking MangaDex…";
  try {
    const rows=await getRows("latest");
    const list=new Map();
    for(const row of rows) {
      const a=row.attributes;
      const manga=row.relationships.find(r=>r.type==="manga");
      if(!manga?.attributes || list.has(manga.id) || a.externalUrl || a.isUnavailable || !a.pages) continue;
      const book=series(manga);
      const entry=document.createElement("button");
      entry.textContent=book.title;
      const number=document.createElement("span");
      number.textContent="Ch. "+(a.chapter || "Extra");
      entry.append(number);
      entry.onclick=()=>showDetails(book);
      list.set(book.id,entry);
      if(list.size===6) break;
    }
    if(!list.size) throw Error();
    byId("updates").replaceChildren(...list.values());
    byId("stamp").textContent="English · Checked "+new Date().toLocaleTimeString()+" · Refreshes every 30 minutes";
  } catch {
    byId("stamp").textContent="Couldn’t refresh releases. Check your connection and try again.";
  } finally { button.disabled=false; }
}

function rememberEdition(s) {
  const last={title:s.name,dex:s.edition,id:s.edition,genres:[],number:s.number,page:s.page+1};
  try {localStorage.setItem("lastEdition",JSON.stringify(last));} catch {}
  showLast(last);
  logReading(last);
}
function showLast(last) {
  if(!last?.dex) return;
  const button=byId("continue");
  button.hidden=false;
  button.textContent="Continue reading  /  "+last.title+"  ·  Ch. "+last.number+"  ·  Page "+last.page+"  →";
  button.onclick=()=>showDetails(last);
}
try {showLast(JSON.parse(localStorage.getItem("lastEdition")));} catch {}
byId("refresh").onclick=latest;
latest();
setInterval(latest,30*60*1000);
