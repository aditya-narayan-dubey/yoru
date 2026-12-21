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
