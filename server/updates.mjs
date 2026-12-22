// The private folder is ignored by Git and never served as a directory.
import { readFile, mkdir, writeFile, rename } from "node:fs/promises";
const folder = new URL("../private/", import.meta.url);
const cache = new URL("titles.json", folder);
const temp = new URL("titles.tmp", folder);
const interval = 30 * 60 * 1000;
export const updates = {titles:[], checked:0, failed:[], busy:false};

async function sync() {
  if (updates.busy) return;
  updates.busy=true;
  const added=[];
  const failed=[];
  for(const lang of ["ja","ko","zh","zh-hk"]) {
    try {
      const path="https://api.mangadex.org/manga?limit=50&includes[]=cover_art&order[createdAt]=desc&originalLanguage[]="+lang+"&availableTranslatedLanguage[]=en&contentRating[]=safe&contentRating[]=suggestive";
      const res=await fetch(path,{signal:AbortSignal.timeout(15000)});
      if(!res.ok) throw Error();
      const {data}=await res.json();
      for(const item of data) {
        const a=item.attributes;
        const cover=item.relationships.find(r=>r.type==="cover_art")?.attributes?.fileName;
        if(!cover || a.originalLanguage!==lang) continue;
        const names=[a.title.en,...a.altTitles.map(t=>t.en),...Object.values(a.title)].filter(Boolean);
        if(!names.length) continue;
        added.push({id:Number(a.links?.mal)||item.id,dex:item.id,lang:lang==="zh-hk"?"zh":lang,
          title:names[0],aliases:[...new Set(names)].slice(1,6),created:a.createdAt,
          cover:"/cover/"+item.id+"/"+cover,
          genres:a.tags.filter(t=>t.attributes.group==="genre").map(t=>t.attributes.name.en)});
      }
    } catch { failed.push(lang); }
  }
  const unique=new Map();
  for(const book of [...updates.titles,...added]) unique.set(book.dex,book);
  updates.titles=[...unique.values()].sort((a,b)=>b.created.localeCompare(a.created));
  updates.failed=failed;
  updates.checked=Date.now();
  updates.busy=false;
  try {
    await mkdir(folder,{recursive:true});
    await writeFile(temp,JSON.stringify(updates));
    await rename(temp,cache);
  } catch { console.warn("Could not save catalog additions to disk."); }
}

export async function startUpdates() {
  try {
    const saved=JSON.parse(await readFile(cache,"utf8"));
    if(Array.isArray(saved.titles)) updates.titles=saved.titles;
  } catch {}
  sync();
  setInterval(sync,interval);
}
