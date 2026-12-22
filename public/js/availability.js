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

function adjacent(a,b) {
  if(!a || !b) return false;
  const from=a.attributes.chapter, to=b.attributes.chapter;
  if(!/^\d+(\.\d+)?$/.test(from)||!/^\d+(\.\d+)?$/.test(to)) return false;
  return +to>+from && +to<=Math.floor(+from)+1;
}

function displayCoverage(id) {
  const summary=summaries.get(id);
  if(!summary) return;
  const {list,more,rows}=summary;
  const meta=profiles.get(id);
  const numbers=[...new Set(list.map(r=>Number(r.attributes.chapter)).filter(n=>Number.isInteger(n)&&n>0))].sort((a,b)=>a-b);
  const gaps=[];
  let last=0;
  function missing(start,end) {
    if(end>=start) gaps.push(start===end?String(start):start+"–"+end);
  }
  for(const n of numbers) {missing(last+1,n-1); last=n;}
  const final=Number(meta?.lastChapter);
  if(!more && Number.isInteger(final)) missing(last+1,final);
  const state=more?"More to check":!list.length?"Unavailable":gaps.length?"Partial":
    meta?.status==="completed" && final>0 && final===last?"Complete":"Available";
  const label=state+" · "+list.length+" English";
  availability.set(id,label);
  document.querySelectorAll(".card[data-edition]").forEach(card=>{
    if(card.dataset.edition===id) card.querySelector(".availability").textContent=label;
  });
  if(byId("coverage").dataset.id!==id) return;
  const coverage=byId("coverage");
  coverage.textContent=label+" in Yoru"+(gaps.length?" · Missing Ch. "+gaps.slice(0,10).join(", ")+(gaps.length>10?" …":""):"");
  if(more) coverage.append(" · Load more for the full list.");
  const outlets=byId("outlets");
  outlets.replaceChildren();
  const groups=new Map();
  for(const {attributes:a} of rows) {
    if(!a.externalUrl || a.isUnavailable) continue;
    try {
      const url=new URL(a.externalUrl);
      if(url.protocol!=="https:" || url.username || url.password) continue;
      const host=url.hostname.replace(/^www\./,"");
      if(!groups.has(host)) groups.set(host,[]);
      groups.get(host).push({url,chapter:a.chapter});
    } catch {}
  }
  if(groups.size) {
    outlets.textContent="External listings · Open in a new tab. Access may require payment or sign-in.";
    for(const [host,links] of groups) {
      const group=document.createElement("details");
      const heading=document.createElement("summary");
      heading.textContent=host+" · "+links.length+" links";
      group.append(heading);
      for(const entry of links){
        const link=document.createElement("a");
        link.href=entry.url.href;
        link.target="_blank";
        link.rel="noopener noreferrer";
        link.textContent="Ch. "+(entry.chapter || "Extra")+" ↗";
        group.append(link);
      }
      outlets.append(group);
    }
  }
}

function alternateEditions(data,signal) {
  const box=byId("editions");
  box.replaceChildren();
  for(const item of data.relationships.filter(r=>r.type==="manga" && ["monochrome","colored"].includes(r.related))) {
    const name=item.attributes?.title?.en || item.related;
    const button=document.createElement("button");
    button.textContent="Checking "+name+" ("+item.related+")…";
    button.onclick=()=>showDetails({id:item.id,dex:item.id,title:name,genres:[]});
    box.append(button);
    fetch("/feed?id="+item.id,{signal}).then(r=>r.json()).then(feed=>{
      const count=new Set(feed.data.filter(readable).map(r=>r.attributes.chapter||r.id)).size;
      button.textContent=name+" · "+item.related+" · "+count+(feed.total>feed.data.length?"+":"")+" in Yoru";
    }).catch(()=>{button.textContent="Check "+name+" · "+item.related;});
  }
}
function readable({attributes:a}) {return !a.externalUrl && !a.isUnavailable && a.pages>0;}

async function archivePages(file) {
  const limit=250*1024*1024;
  if(file.size>limit) throw Error("Choose an archive under 250 MB.");
  const pages=[];
  let total=0;
  const zip=new fflate.Unzip(entry=>{
    const ext=entry.name.match(/\.(png|jpe?g|webp)$/i);
    if(!ext || entry.name.includes("__MACOSX")) return;
    if(pages.length>=1000) throw Error("Limit of 1,000 images per archive.");
    const parts=[];
    entry.ondata=(error,chunk,final)=>{
      if(error) throw error;
      total+=chunk.length;
      if(total>limit) throw Error("Extracted images exceed 250 MB.");
      parts.push(chunk.slice());
      if(final) pages.push(new File(parts,entry.name,{type:"image/"+ext[1].toLowerCase().replace(/^jpg$/,"jpeg")}));
    };
    entry.start();
  });
  zip.register(fflate.UnzipInflate);
  for(let i=0;i<file.size;i+=16384) {
    zip.push(new Uint8Array(await file.slice(i,i+16384).arrayBuffer()),i+16384>=file.size);
  }
  if(!pages.length) throw Error("No JPG, PNG or WebP pages found.");
  return pages;
}
