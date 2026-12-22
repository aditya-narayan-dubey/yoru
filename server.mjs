import {allow,origin,port} from "./server/access.mjs";
import {komga} from "./server/komga.mjs";
import {directory} from "./server/providers.mjs";
import {updates,startUpdates} from "./server/updates.mjs";
// Run with node server.mjs. Only serve the reader files on this computer.
import {createServer} from "node:http";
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
// Keep recent image addresses in memory. No manga files are written to disk.
const images=new Map();
createServer(async (req,res)=>{
  try {
    const url = new URL(req.url,origin);
    const file = url.pathname.slice(1) || "index.html";
    if(!await allow(req,res,file)) return;
    if(file==="komga") {
      if(req.headers["sec-fetch-site"]!=="same-origin") return res.writeHead(403).end();
      return await komga(url,res);
    }
    if(file==="directory") {
      const rows=await directory(url.searchParams.get("series"));
      return res.writeHead(rows?200:404,{"Content-Type":"application/json"}).end(JSON.stringify(rows));
    }
    if(file==="updates") return res.writeHead(200,{"Content-Type":"application/json","Cache-Control":"no-store"}).end(JSON.stringify(updates));
    if(Object.hasOwn(files,file)){
      const data = await readFile(new URL("./public/"+assetPath(file),import.meta.url));
      return res.writeHead(200,{"Content-Type":files[file]}).end(data);
    }
    const cover=/^cover\/([a-f0-9-]{36})\/([a-f0-9-]{36}\.(?:jpg|jpeg|png|webp))$/.exec(file);
    if(cover || images.has(file)){
      const image=await fetch(cover ? "https://uploads.mangadex.org/covers/"+cover[1]+"/"+cover[2]+".512.jpg" : images.get(file),{redirect:"error",signal:AbortSignal.timeout(25000)});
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
      const host=new URL(data.baseUrl);
      if(host.protocol!=="https:" || !/\.mangadex\.(network|org)$/.test(host.hostname)) throw Error();
      data.urls=data.chapter.data.map((name,i)=>{
        const key="image/"+id+"/"+i;
        images.set(key,host.origin+"/data/"+data.chapter.hash+"/"+name);
        return "/"+key;
      });
      while(images.size>3000) images.delete(images.keys().next().value);
    }
    res.writeHead(response.status,{"Content-Type":"application/json","Cache-Control":"no-store"}).end(JSON.stringify(data));
  } catch { if(!res.headersSent) res.writeHead(502); res.end(); }
}).listen(port,"127.0.0.1",()=>console.log("Open "+origin));
if(process.env.YORU_NO_UPDATES!=="1") startUpdates();
