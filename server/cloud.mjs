import {validConfig,validState} from "./cloud-validation.mjs";
import {readFileSync} from "node:fs";
const {SUPABASE_URL:base,SUPABASE_PUBLISHABLE_KEY:apikey,YORU_EMAIL:email}=process.env;
const name="__Host-yoru";
const cookie=(token,age)=>name+"="+token+"; Secure; HttpOnly; SameSite=Strict; Path=/; Max-Age="+age;
function request(path,token,options={}){
  return fetch(base+path,{...options,redirect:"error",signal:AbortSignal.timeout(12000),
    headers:{apikey,"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{}),...options.headers}});
}
async function body(req,max){
  if(req.body!==undefined){
    const raw=Buffer.isBuffer(req.body)?req.body.toString("utf8"):req.body;
    const data=typeof raw==="string"?JSON.parse(raw):raw;
    if(Buffer.byteLength(JSON.stringify(data))>max) throw Error();
    return data;
  }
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
  if(!validConfig(base,apikey,email)) return end(503);
  const origin="https://"+req.headers.host;
  const post=req.method==="POST";
  if(post && (req.headers.origin!==origin || req.headers["content-type"]!=="application/json")) return end(403);
  if(!post && req.method!=="GET") return end(405);
  const token=req.headers.cookie?.split(/;\s*/).find(x=>x.startsWith(name+"="))?.slice(name.length+1);
  if(file==="api/login" && post){
    let password;
    try{password=(await body(req,2048)).password}catch{return end(400)}
    if(typeof password!=="string"||password.length<14||password.length>256) return end(400);
    const result=await request("/auth/v1/token?grant_type=password",null,{
      method:"POST",body:JSON.stringify({email,password})});
    if(!result.ok) return end(result.status===429?429:result.status>=500?503:401);
    const auth=await result.json();
    if(!auth.access_token || !Number.isSafeInteger(auth.expires_in) || auth.user?.email!==email) return end(403);
    res.setHeader("Set-Cookie",cookie(auth.access_token,auth.expires_in));
    return end(200);
  }
  if(!post && ["login.js","moon.svg","manifest.webmanifest","sw.js","offline.html","icon-192.png","icon-512.png"].includes(file)) return true;
  if(file==="api/logout" && post){
    res.setHeader("Set-Cookie",cookie("",0));
    if(token) await request("/auth/v1/logout?scope=local",token,{method:"POST"}).catch(()=>{});
    return end(200);
  }
  const user=token?await request("/auth/v1/user",token):null;
  if(user && (user.status===429||user.status>=500)) return end(503);
  if(!user?.ok || (await user.json()).email!==email){
    if(file==="index.html" && !post){
      const html=readFileSync(new URL("../public/login.html",import.meta.url),"utf8");
      res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"}).end(html.replace("OWNER_ACTION","Sign in"));
      return false;
    }
    return end(401);
  }
  if(file==="api/state"){
    let change;
    if(post){
      try{change=await body(req,4000000)}catch{return end(400)}
      if(!validState(change?.data)) return end(400);
    }
    if(post && (!Number.isSafeInteger(change.rev)||change.rev<0)) return end(400);
    const result=await request("/rest/v1/yoru_state?select=rev,data"+(post?"&rev=eq."+change.rev:""),token,
      post?{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify({rev:change.rev+1,data:change.data})}:{});
    if(!result.ok) return end(502);
    const [row]=await result.json();
    if(!row) return end(post?409:503);
    return end(200,post?{rev:row.rev}:row);
  }
  return post?end(405):true;
}
