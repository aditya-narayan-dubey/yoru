import {allow} from "../server/cloud.mjs";
import {directory} from "../server/providers.mjs";
import {updates,sync} from "../server/cloud-updates.mjs";
import {readFile} from "node:fs/promises";
const files = {
  "login.js":"text/javascript",
  "activity.js":"text/javascript",
  "insights.js":"text/javascript",
  "sw.js":"text/javascript",
  "offline.html":"text/html",
  "manifest.webmanifest":"application/manifest+json",
  "icon-192.png":"image/png",
  "icon-512.png":"image/png",
  "sources.js":"text/javascript",
  "fflate.js":"text/javascript",
  "availability.js":"text/javascript",
  "moon.svg":"image/svg+xml",
  "studio.js":"text/javascript",
  "studio.css":"text/css",
  "catalog.js":"text/javascript",
  "home.js":"text/javascript",
  "index.html":"text/html",
  "style.css":"text/css",
  "reader.js":"text/javascript",
  "discover.js":"text/javascript",
  "chapters.js":"text/javascript",
  "night.svg":"image/svg+xml",
  "window.svg":"image/svg+xml",
  "dawn.svg":"image/svg+xml"
};
// Preserve existing URLs, including the root service worker scope.
// Only explicitly listed files can be served.
function assetPath(file) {
  if(file==="catalog.js") return "data/"+file;
  if(file==="fflate.js") return "vendor/"+file;
  if(file==="sw.js") return file;
  if(file.endsWith(".js")) return "js/"+file;
  if(file.endsWith(".css")) return "css/"+file;
  if(/\.(png|svg)$/.test(file)) return "images/"+file;
  return file;
}
const pages=new Map();
function remember(id,data){
  if(pages.size>=32) pages.delete(pages.keys().next().value);
  const urls=pageUrls(data);
  pages.set(id,{urls,expiry:Date.now()+300000});
  return urls;
}
export default async function handler(req,res){
  try {
    const url = new URL(req.url,"https://localhost");
    const file = (req.query?.yoruPath ?? url.searchParams.get("yoruPath") ?? url.pathname.slice(1)) || "index.html";
    if(typeof file!=="string") return res.writeHead(400).end();
    if(!await allow(req,res,file)) return;
    // Cloud has no local Komga adapter. An empty list hides its optional panel.
    if(file==="komga" && !url.searchParams.has("book")) return res.writeHead(200,{"Content-Type":"application/json"}).end("[]");
    if(file==="updates" && Date.now()-updates.checked>1800000) await sync();
    if(file==="directory") {
      const rows=await directory(url.searchParams.get("series"));
      return res.writeHead(rows?200:404,{"Content-Type":"application/json"}).end(JSON.stringify(rows));
    }
    if(file==="updates") return res.writeHead(200,{"Content-Type":"application/json","Cache-Control":"no-store"}).end(JSON.stringify(updates));
    if(Object.hasOwn(files,file)){
      const data = await readFile(new URL("../public/"+assetPath(file),import.meta.url));
      return res.writeHead(200,{"Content-Type":files[file]}).end(data);
    }
    const cover=/^cover\/([a-f0-9-]{36})\/([a-f0-9-]{36}\.(?:jpg|jpeg|png|webp))$/.exec(file);
    const page=/^image\/([a-f0-9-]{36})\/(\d{1,4})$/.exec(file);
    let pageUrl;
    if(page){
      const cached=pages.get(page[1]);
      if(cached?.expiry>Date.now()) pageUrl=cached.urls[Number(page[2])];
      else {
        const manifest=await fetch("https://api.mangadex.org/at-home/server/"+page[1],{signal:AbortSignal.timeout(12000)});
        if(!manifest.ok) return res.writeHead(502).end();
        pageUrl=remember(page[1],await manifest.json())[Number(page[2])];
      }
      if(!pageUrl) return res.writeHead(404).end();
    }
    if(cover || pageUrl){
      const image=await fetch(cover ? "https://uploads.mangadex.org/covers/"+cover[1]+"/"+cover[2]+".512.jpg" : pageUrl,{redirect:"error",signal:AbortSignal.timeout(25000)});
      const type=image.headers.get("content-type");
      if(!image.ok || !/^image\/(jpeg|png|webp|gif|avif)$/.test(type)) return res.writeHead(502).end();
      const bytes=Buffer.from(await image.arrayBuffer());
      return res.writeHead(200,{"Content-Type":type,"Cache-Control":cover?"private,max-age=86400":"private,max-age=300"}).end(bytes);
    }
    const id = url.searchParams.get("id");
    const title = url.searchParams.get("title");
    let path;
    const since=new Date(Date.now()-90*86400000).toISOString().slice(0,19);
    const popular="manga?limit=10&includes[]=cover_art&order[followedCount]=desc&contentRating[]=safe";
    if(file==="trending") path=popular+"&createdAtSince="+since;
    if(file==="popular") path=popular;
    if(file==="latest") path="chapter?limit=30&includes[]=manga&translatedLanguage[]=en&order[readableAt]=desc&contentRating[]=safe";
    if(file==="find" && title && title.length<=150)
      path="manga?title="+encodeURIComponent(title)+"&limit=10";
    if(/^[a-f0-9-]{36}$/.test(id)){
      if(file==="newest") path="manga/"+id+"/feed?translatedLanguage[]=en&order[readableAt]=desc&limit=20";
      if(file==="profile") path="manga/"+id+"?includes[]=author&includes[]=artist&includes[]=manga&includes[]=cover_art";
      if(file==="score") path="statistics/manga/"+id;
      if(file==="feed") path="manga/"+id+"/feed?translatedLanguage[]=en&order[chapter]=asc&limit=100";
      const offset=Number(url.searchParams.get("offset"));
      if(file==="feed" && Number.isInteger(offset) && offset>0 && offset<10000) path+="&offset="+offset;
      if(file==="pages") path="at-home/server/"+id;
    }
    if(!path) return res.writeHead(404).end();
    const response=await fetch("https://api.mangadex.org/"+path,{signal:AbortSignal.timeout(15000)});
    const data=await response.json();
    if(file==="pages" && response.ok){
      data.urls=remember(id,data).map((_,i)=>"/image/"+id+"/"+i);
    }
    res.writeHead(response.status,{"Content-Type":"application/json","Cache-Control":"no-store"}).end(JSON.stringify(data));
  } catch { if(!res.headersSent) res.writeHead(502); res.end(); }
}
function pageUrls(data){
  const host=new URL(data.baseUrl);
  if(host.protocol!=="https:" || !/\.mangadex\.(network|org)$/.test(host.hostname)) throw Error();
  return data.chapter.data.map(name=>host.origin+"/data/"+data.chapter.hash+"/"+name);
}
