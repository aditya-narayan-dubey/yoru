// Public directory links only. No session, page images or subscriber content.
const viz=new Set(["naruto","one-piece","bleach","jujutsu-kaisen","chainsaw-man","demon-slayer-kimetsu-no-yaiba","my-hero-academia","one-punch-man","death-note","hunter-x-hunter"]);
const cache=new Map();
export async function directory(key) {
  const tapas=key==="solo-leveling";
  if(!tapas && !viz.has(key)) return null;
  const previous=cache.get(key);
  if(previous?.expires>Date.now()) return previous.data;
  const home=tapas?"https://tapas.io/series/solo-leveling-comic/info":"https://www.viz.com/shonenjump/chapters/"+key;
  const response=await fetch(home,{signal:AbortSignal.timeout(18000)});
  if(!response.ok) throw Error();
  const html=await response.text();
  const entries=new Map();
  if(tapas){
    for(const match of html.matchAll(/href="\/episode\/(\d+)"[^>]*>[\s\S]{0,2400}?class="scene">\s*Episode\s+(\d+)/g))
      entries.set(match[2],"https://tapas.io/episode/"+match[1]);
  } else {
    for(const [,slug,n,id] of html.matchAll(/\/shonenjump\/([a-z0-9-]+)-chapter-(\d+)\/chapter\/(\d+)/g)){
      if(slug===key) entries.set(n,"https://www.viz.com/shonenjump/"+slug+"-chapter-"+n+"/chapter/"+id+"?action=read");
    }
  }
  const data=[...entries].sort((a,b)=>Number(a[0])-Number(b[0]));
  if(data.length) cache.set(key,{data,expires:Date.now()+3600000});
  return data;
}
