// Run with node server.mjs. Only serve the reader files on this computer.
import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
const files = {"index.html":"text/html","style.css":"text/css","reader.js":"text/javascript","discover.js":"text/javascript","chapters.js":"text/javascript","night.svg":"image/svg+xml","window.svg":"image/svg+xml","dawn.svg":"image/svg+xml"};
// Keep recent image addresses in memory. No manga files are written to disk.
const images=new Map();
createServer(async (req,res)=>{
  try {
    if(req.headers.host !== "127.0.0.1:3210" || req.method !== "GET") return res.writeHead(403).end();
    const url = new URL(req.url,"http://127.0.0.1:3210");
    const file = url.pathname.slice(1) || "index.html";
    if(Object.hasOwn(files,file)){
      const data = await readFile(new URL(file,import.meta.url));
      return res.writeHead(200,{"Content-Type":files[file]}).end(data);
    }
    if(images.has(file)){
      const image=await fetch(images.get(file),{redirect:"error",signal:AbortSignal.timeout(25000)});
      const type=image.headers.get("content-type");
      if(!image.ok || !/^image\/(jpeg|png|webp|gif|avif)$/.test(type)) return res.writeHead(502).end();
      const bytes=Buffer.from(await image.arrayBuffer());
      return res.writeHead(200,{"Content-Type":type,"Cache-Control":"no-store"}).end(bytes);
    }
    const id = url.searchParams.get("id");
    const title = url.searchParams.get("title");
    let path;
    if(file==="find" && title && title.length<=150)
      path="manga?title="+encodeURIComponent(title)+"&limit=10";
    if(/^[a-f0-9-]{36}$/.test(id)){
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
  } catch { res.writeHead(502).end(); }
}).listen(3210,"127.0.0.1",()=>console.log("Open http://127.0.0.1:3210"));
