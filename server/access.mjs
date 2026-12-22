import {DatabaseSync} from "node:sqlite";
import {randomBytes,scrypt,timingSafeEqual} from "node:crypto";
import {promisify} from "node:util";
import {mkdirSync,readFileSync} from "node:fs";
import {join} from "node:path";
import {fileURLToPath} from "node:url";

export const port=Number(process.env.YORU_PORT||3210);
const local="http://127.0.0.1:"+port;
export const origin=process.env.YORU_ORIGIN||local;
const host=new URL(origin);
if(host.origin!==origin || (origin!==local && host.protocol!=="https:"))
  throw Error("Set YORU_ORIGIN to the exact HTTPS origin without a trailing slash.");

const folder=process.env.YORU_DATA||fileURLToPath(new URL("../private/",import.meta.url));
mkdirSync(folder,{recursive:true,mode:0o700});
const db=new DatabaseSync(join(folder,"reader.sqlite"));
db.exec("CREATE TABLE IF NOT EXISTS owner(id INTEGER PRIMARY KEY CHECK(id=1),salt TEXT,hash BLOB); CREATE TABLE IF NOT EXISTS cloud(id INTEGER PRIMARY KEY CHECK(id=1),rev INTEGER,body TEXT)");
let owner=db.prepare("SELECT * FROM owner").get();
if(!owner && origin!==local) throw Error("Create the owner on loopback before enabling HTTPS deployment.");
const derive=(password,salt)=>promisify(scrypt)(password,salt,64,{N:131072,r:8,p:1,maxmem:192*1024*1024});
const sessions=new Map();
const name=origin===local?"yoru":"__Host-yoru";
const cookie=(value,seconds)=>name+"="+value+"; Path=/; HttpOnly; SameSite=Strict; Max-Age="+seconds+(origin===local?"":"; Secure");
let busy=false, attempts=[];
const keys=/^(shelves|yoru-books|recentBooks|lastEdition|readerPrefs|palette|samplePage|watchList|progress-[a-f0-9-]{36}|activity-[a-f0-9-]{36})$/;
async function body(req,max){
  let size=0,parts=[];
  for await(const chunk of req){
    if((size+=chunk.length)>max) throw Error();
    parts.push(chunk);
  }
  return JSON.parse(Buffer.concat(parts).toString());
}

export async function allow(req,res,file){
  const end=(code,value={})=>{
    res.writeHead(code,{"Content-Type":"application/json"}).end(JSON.stringify(value));
    return false;
  };
  res.setHeader("Cache-Control","private, no-store");
  res.setHeader("Referrer-Policy","no-referrer");
  res.setHeader("X-Content-Type-Options","nosniff");
  res.setHeader("Content-Security-Policy","default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data: https:; connect-src 'self' https://api.jikan.moe; frame-src blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'");
  if(req.headers.host!==host.host) return end(403);
  const post=req.method==="POST";
  if(post && (req.headers.origin!==origin || req.headers["content-type"]!=="application/json")) return end(403);
  if(!post && req.method!=="GET") return end(405);
  const token=req.headers.cookie?.split(/;\s*/).find(x=>x.startsWith(name+"="))?.slice(name.length+1);
  const now=Date.now();
  for(const [key,expiry] of sessions) if(expiry<=now) sessions.delete(key);
  if(file==="api/login" && post){
    attempts=attempts.filter(t=>now-t<60000);
    if(busy || attempts.length>=6) return end(429);
    attempts.push(now);busy=true;
    try{
      const {password,setup}=await body(req,2048);
      if(typeof password!=="string"||password.length<14||password.length>256) return end(400);
      if(!owner && (!setup || origin!==local)) return end(403);
      const salt=owner?.salt||randomBytes(24).toString("hex");
      const hash=await derive(password,salt);
      if(!owner){
        db.prepare("INSERT INTO owner VALUES(1,?,?)").run(salt,hash);
        owner={salt,hash};
      } else if(!timingSafeEqual(owner.hash,hash)) return end(401);
      const id=randomBytes(32).toString("hex");
      sessions.delete(token);
      if(sessions.size>=12) sessions.delete(sessions.keys().next().value);
      sessions.set(id,now+43200000);
      res.setHeader("Set-Cookie",cookie(id,43200));
      attempts=[];
      return end(200);
    }catch{return end(400)}finally{busy=false}
  }
  if(!post && ["login.js","moon.svg","manifest.webmanifest","sw.js","offline.html","icon-192.png","icon-512.png"].includes(file)) return true;
  if(!sessions.has(token)){
    if(file==="index.html" && !post){
      const html=readFileSync(new URL("../public/login.html",import.meta.url),"utf8");
      res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"}).end(html.replace("OWNER_ACTION",owner?"Sign in":"Create owner password"));
      return false;
    }
    return end(401);
  }
  if(file==="api/logout" && post){
    sessions.delete(token);
    res.setHeader("Set-Cookie",cookie("",0));
    return end(200);
  }
  if(file==="api/state"){
    let change;
    if(post){
      try{change=await body(req,4000000)}catch{return end(400)}
      if(!change?.data || Array.isArray(change.data)||typeof change.data!=="object"||
         Object.entries(change.data).some(([k,v])=>!keys.test(k)||typeof v!=="string")) return end(400);
    }
    const row=db.prepare("SELECT * FROM cloud").get();
    const rev=row?.rev||0;
    if(!post) return end(200,{rev,data:JSON.parse(row?.body||"{}")});
    if(change.rev!==rev) return end(409);
    db.prepare("INSERT OR REPLACE INTO cloud VALUES(1,?,?)").run(rev+1,JSON.stringify(change.data));
    return end(200,{rev:rev+1});
  }
  return post?end(405):true;
}
