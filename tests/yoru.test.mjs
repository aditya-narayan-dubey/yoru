import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import '../public/js/activity.js';

test('streaks cross month boundaries and expire after a missed day',()=>{
  const days={'2026-10-31':{pages:2,seconds:20},'2026-11-01':{pages:5}};
  const totals=YoruStats.totals([days,{'2026-11-01':{pages:1}}],new Date(2026,10,2));
  assert.equal(totals.streak,2);
  assert.equal(totals.pages,8);
  assert.equal(totals.best,2);
  assert.equal(YoruStats.totals([days],new Date(2026,10,3)).streak,0);
});
test('recommendations filter saved titles and rank shared genres',()=>{
  const list=['Action','Drama','Action'].map((g,id)=>({id,title:String(id),genres:[g]}));
  assert.deepEqual(YoruStats.recommend(list,[[list[0],2]]),[list[2]]);
});
test('sync preserves parallel additions and local removals',()=>{
  const out=YoruStats.merge({shelves:'{"a":1}'},{shelves:'{"b":2}'},{shelves:'{"a":1,"c":3}'});
  assert.deepEqual(JSON.parse(out.shelves),{b:2,c:3});
});
test('owner login, access control, persistence and sync',async t=>{
  const folder=await mkdtemp(join(tmpdir(),'yoru-test-'));
  const port=String(33000+Math.floor(Math.random()*10000));
  const origin='http://127.0.0.1:'+port;
  const proc=spawn(process.execPath,['server.mjs'],{env:{...process.env,YORU_PORT:port,YORU_DATA:folder,YORU_ORIGIN:'',YORU_NO_UPDATES:'1'},windowsHide:true});
  t.after(async()=>{
    if(proc.exitCode===null){ const done=once(proc,'exit');proc.kill();await done; }
    await rm(folder,{recursive:true,force:true});
  });
  await Promise.race([once(proc.stdout,'data'),once(proc,'exit').then(()=>{throw Error('server exited')})]);
  const password=randomUUID();
  let cookie='';
  const call=(path,body,from=origin)=>fetch(origin+path,{method:body?'POST':'GET',headers:{cookie,origin:from,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
  assert.equal((await call('/api/state')).status,401);
  assert.equal((await call('/api/login',{setup:true,password},'https://example.org')).status,403);
  assert.equal((await call('/api/login',{setup:true,password:'short'})).status,400);
  const login=await call('/api/login',{setup:true,password});
  assert.equal(login.status,200);
  assert.match(login.headers.get('set-cookie'),/HttpOnly; SameSite=Strict/);
  cookie=login.headers.get('set-cookie').split(';')[0];
  assert.equal((await call('/private/reader.sqlite')).status,404);
  assert.equal((await call('/api/state',{rev:0,data:{apiKey:"fake"}})).status,400);
  assert.equal((await call('/api/state',{rev:0,data:{palette:'"Ocean"'}})).status,200);
  assert.equal((await call('/api/state',{rev:0,data:{}})).status,409);
  assert.equal((await call('/api/logout',{})).status,200);
  assert.equal((await call('/api/state')).status,401);
  assert.equal((await call('/api/login',{password:randomUUID()})).status,401);
  if(!process.env.YORU_BROWSER_TEST) return;
  const {chromium}=await import(process.env.YORU_BROWSER_TEST.startsWith('./') ? '../'+process.env.YORU_BROWSER_TEST : process.env.YORU_BROWSER_TEST);
  const browser=await chromium.launch({channel:process.env.YORU_CHANNEL||'msedge',headless:true});
  try{
    const errors=[];
    async function open(width){
      const context=await browser.newContext({viewport:{width,height:850}});
      const page=await context.newPage();
      page.setDefaultTimeout(5500);
      page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
      await page.route('**/*',route=>{
        const url=new URL(route.request().url());
        if(url.origin!==origin||/^\/(cover|image)\//.test(url.pathname))return route.abort();
        if(url.pathname==='/feed') return route.fulfill({json:{data:[{id:"abc",attributes:{chapter:"1",pages:2}}],total:1}});
        if(url.pathname==='/pages') return route.fulfill({json:{chapter:{data:["a","b"]},baseUrl:"https://example.org",urls:["/night.svg","/window.svg"]}});
        if(url.pathname==='/newest')return route.fulfill({json:{data:[{id:'chapter',attributes:{pages:5,chapter:'7',readableAt:new Date(Date.now()+5000).toISOString()}}]}});
        if(/^\/(updates|latest|popular|trending|profile|score|feed|find|directory|komga)/.test(url.pathname))return route.fulfill({json:{data:[],titles:[],total:0}});
        return route.continue();
      });
      await page.goto(origin);
      await page.fill('input[type=password]',password);
      await page.click('form button');
      await page.waitForSelector('#statsButton');
      await page.waitForFunction(()=>document.querySelector('#syncState').textContent.startsWith('Synced'));
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      if(await page.isVisible('#hot')) await page.click('#laterPick');
      return page;
    }
    const page=await open(1366);
    assert.equal(await page.inputValue('#theme'),'Ocean');
    await page.click('#read');
    await page.waitForFunction(()=>localStorage.getItem('activity-'+JSON.parse(localStorage.device)));
    await page.click('#next');
    await page.selectOption('#layout','double');
    await page.click('#close');
    const zip=await page.evaluate(async()=>{
      const img=new Uint8Array(await (await fetch('/icon-192.png')).arrayBuffer());
      return Array.from(fflate.zipSync({'private-test-page.png':img}));
    });
    await page.setInputFiles('#files',{name:'private-test.cbz',mimeType:'application/zip',buffer:Buffer.from(zip)});
    await page.waitForSelector('#viewer[open]');
    await page.waitForFunction(()=>document.querySelector('#strip img')?.naturalWidth===192);
    await page.click('#close');
    await page.setInputFiles('#files',{name:'private-test.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n%%EOF')});
    await page.waitForSelector('#pdfBox[open]');
    await page.click('#pdfClose');
    await page.click('#grid .seriesButton');
    await page.waitForSelector('#choices button');
    assert.doesNotMatch(await page.textContent('#notice'),/Run node/);
    await page.click('#localShelf summary');
    await page.fill('#localNumber','2');
    const chooser=page.waitForEvent('filechooser');
    await page.click('#attach');
    await (await chooser).setFiles({name:'private-test.cbz',mimeType:'application/zip',buffer:Buffer.from(zip)});
    await page.click('#copies button:first-child');
    await page.waitForSelector('#viewer[open]');
    await page.click('#close');
    await page.click('#favorite');
    await page.click('#watch');
    await page.waitForFunction(()=>localStorage.alerts);
    await page.click('#choices button:first-child');
    await page.waitForSelector('#viewer[open]');
    await page.selectOption('#layout','single');
    await page.click('#next');
    await page.click('#close');
    await page.waitForSelector('#choices .resume');
    await page.click('#back');
    await page.click('#statsButton');
    await page.waitForSelector('#personal .card');
    assert.ok(Number(await page.textContent('#pageTotal'))>0);
    assert.match(await page.textContent('#inbox'),/Ch. 7/);
    await page.click('#syncNow');
    await page.waitForFunction(async()=>!!(await (await fetch('/api/state')).json()).data.shelves);
    const synced=await page.evaluate(async()=> (await (await fetch('/api/state')).json()).data);
    assert.doesNotMatch(JSON.stringify(synced),/private-test|personal-|blob:|data:image|apiKey/);
    const phone=await open(390);
    await phone.click('#statsButton');
    await phone.waitForSelector('#personal .card');
    await phone.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
    const cacheKeys=await phone.evaluate(async()=> (await (await caches.open("yoru-public-v1")).keys()).map(r=>new URL(r.url).pathname));
    assert.deepEqual(cacheKeys.sort(),["/icon-192.png","/icon-512.png","/manifest.webmanifest","/moon.svg","/offline.html"]);
    await phone.context().setOffline(true);
    await phone.reload();
    await phone.waitForSelector('h1');
    assert.equal(await phone.textContent('h1'),'Yoru is offline');
    await phone.context().setOffline(false);
    await phone.reload();
    await phone.click('#statsButton');
    await phone.click('#logout');
    await phone.waitForSelector('input[type=password]');
    assert.deepEqual(errors,[]);
  }finally{await browser.close()}
});

test('HTTPS mode refuses an unclaimed database and checks secure cookies after setup',async t=>{
  const folder=await mkdtemp(join(tmpdir(),'yoru-https-'));
  t.after(()=>rm(folder,{recursive:true,force:true}));
  const env={...process.env,YORU_DATA:folder,YORU_ORIGIN:"https://yoru.home.arpa",YORU_PORT:"3210"};
  const {spawnSync}=await import("node:child_process");
  const run=(code,vars=env)=>spawnSync(process.execPath,['--input-type=module','-e',code],{env:vars,encoding:"utf8",windowsHide:true});
  assert.match(run('import "./server/access.mjs"').stderr,/Create the owner/);
  const login=`
    import {allow,origin} from "./server/access.mjs";
    import {Readable} from "node:stream";
    const req=Readable.from([Buffer.from(JSON.stringify({password:process.env.TEST_PASSWORD,setup:true}))]);
    Object.assign(req,{method:"POST",headers:{host:new URL(origin).host,origin,"content-type":"application/json"}});
    const res={setHeader(k,v){if(k==="Set-Cookie")console.log(v.split(";").slice(1).join(";"))},writeHead(code){if(code!==200)throw Error(code);return this},end(){}};
    await allow(req,res,"api/login");
  `;
  env.TEST_PASSWORD=randomUUID();
  const setup=run(login,{...env,YORU_ORIGIN:""});
  assert.equal(setup.status,0,setup.stderr);
  const result=run(login);
  assert.equal(result.status,0,result.stderr);
  assert.match(result.stdout,/HttpOnly; SameSite=Strict; Max-Age=43200; Secure/);
});
