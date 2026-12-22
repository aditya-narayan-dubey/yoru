(() => {
  const $=byId, stats=YoruStats, panel=$("insights");
  const device=stored("device",null)||crypto.randomUUID();
  storeValue("device",device);
  const logKey="activity-"+device;
  let lastAction=0, elapsed=Date.now(), viewed=new Set(), visible=new Set();
  function record(pages,seconds) {
    const day=stats.dateKey(new Date()),log=stored(logKey,{});
    const entry=log[day]||{pages:0,seconds:0};
    entry.pages+=pages;
    entry.seconds+=seconds;
    log[day]=entry;
    storeValue(logKey,log);
  }
  const observer=new IntersectionObserver(entries=>{
    for(const e of entries) {
      if(e.isIntersecting) visible.add(e.target); else visible.delete(e.target);
    }
    countPages();
  },{root:view});
  function countPages(){
    if(!reader.open||document.hidden) return;
    for(const image of visible) {
      if(!image.isConnected || !image.naturalWidth || viewed.has(image.alt)) continue;
      viewed.add(image.alt);
      lastAction=Date.now();
      record(1,0);
    }
  }
  function observe(){
    observer.disconnect();visible.clear();
    strip.querySelectorAll("img").forEach(el=>observer.observe(el));
  }
  new MutationObserver(observe).observe(strip,{childList:true,subtree:true});
  strip.addEventListener("load",countPages,true);
  reader.addEventListener("close",()=>{ viewed.clear();visible.clear();lastAction=0; });
  for(const event of ["keydown","pointerdown","wheel","touchmove"]) reader.addEventListener(event,()=>lastAction=Date.now(),{passive:true});
  setInterval(()=>{
    const now=Date.now();
    if(reader.open&&!document.hidden&&viewed.size&&now-lastAction<90000)
      record(0,Math.min(5,Math.round((now-elapsed)/1000)));
    elapsed=now;
  },5000);

  function paint(){
    const totals=stats.totals(Object.keys(localStorage).filter(k=>k.startsWith("activity-")).map(k=>stored(k,{})));
    const {pages,seconds,streak,best,days}=totals;
    $("pageTotal").textContent=pages.toLocaleString();
    $("readTime").textContent=Math.floor(seconds/60)+"m";
    $("streak").textContent=streak+"d";
    $("best").textContent=best+"d";
    const week=[];
    for(let i=6;i>=0;i--){
      const d=new Date();d.setDate(d.getDate()-i);
      week.push([d.toLocaleDateString(undefined,{weekday:"short"}),days[stats.dateKey(d)]||0]);
    }
    $("week").replaceChildren(...week.map(([day,count])=>{
      const bar=document.createElement("span");
      bar.textContent=count;
      const fill=document.createElement("i");
      fill.style.height=(3+55*count/Math.max(1,...week.map(x=>x[1])))+"px";
      bar.append(fill,day);return bar;
    }));
    $("awards").replaceChildren(...[[pages,1,"First page"],[pages,100,"100 pages"],[best,3,"3-day streak"],[best,7,"7-day streak"],[seconds,3600,"One hour"]].map(([value,target,label])=>{
      const badge=document.createElement("span");
      badge.classList.toggle("earned",value>=target);
      badge.textContent=(value>=target?"★ ":"☆ ")+label;return badge;
    }));
    const inputs=[...bookmarks.map(b=>[b,2]),...Object.values(shelves).map(x=>[x.book,x.liked?5:x.state==="Dropped"?-3:3]),
      ...recentBooks.map(b=>[library.find(x=>x.dex===b.dex||x.title===b.title)||b,2])];
    const picks=stats.recommend(library,inputs);
    $("personal").replaceChildren();
    $("reason").textContent=picks.length?"Based on genres in your library and reading history.":"Bookmark a title or add a favorite to get suggestions.";
    picks.forEach(b=>renderCard(b,$("personal")));
    showAlerts();
  }
  $("statsButton").onclick=()=>{paint();panel.showModal()};
  $("exitStats").onclick=()=>panel.close();
  document.addEventListener("stars",()=>{if(panel.open) paint()});
  const watch=$("watch"),uuid=/^[a-f0-9-]{36}$/;
  function edition(){
    return activeBook?.dex||staffCovers[activeBook?.id]?.split("/")[2]||library.find(b=>b.id===activeBook?.id)?.dex;
  }
  function watchLabel(){
    const id=edition();
    watch.hidden=!uuid.test(id);
    const on=!!stored("watchList",{})[id];
    watch.textContent=on?"Watching chapters ✓":"Watch chapters";
    watch.setAttribute("aria-pressed",on);
  }
  document.addEventListener("series-open",watchLabel);
  watchLabel();
  watch.onclick=()=>{
    const id=edition(),list=stored("watchList",{});
    if(list[id]) delete list[id];
    else list[id]={title:activeBook.title,since:Date.now()};
    storeValue("watchList",list);watchLabel();sync();
    $("saveNote").textContent=list[id]?"Watching new English chapters. See Insights for alerts.":"Chapter alerts stopped.";
    check();
  };
  function showAlerts(){
    const alerts=stored("alerts",[]);
    $("statsButton").textContent=alerts.length?"Insights · "+alerts.length:"Insights";
    $("clearAlerts").hidden=!alerts.length;
    $("inbox").replaceChildren(...alerts.map(item=>{
      const button=document.createElement("button");
      button.textContent=item.title+" · Ch. "+item.number;
      button.onclick=()=>showDetails({title:item.title,id:item.id,dex:item.id,genres:[]});
      return button;
    }));
    $("watching").textContent=Object.keys(stored("watchList",{})).length+" editions watched · Checks every 15 minutes while open.";
  }
  $("clearAlerts").onclick=()=>{storeValue("alerts",[]);showAlerts()};
  function notificationLabel(){
    $("notify").textContent=stored("desktopAlerts",false)&&window.Notification?.permission==="granted"?"Disable device alerts":"Enable device alerts";
  }
  notificationLabel();
  $("notify").onclick=async()=>{
    if(stored("desktopAlerts",false)&&window.Notification?.permission==="granted"){
      storeValue("desktopAlerts",false);notificationLabel();return;
    }
    if(!("Notification" in window) || !navigator.serviceWorker) return $("notify").textContent="Use in-app alerts";
    const enabled=await Notification.requestPermission()==="granted";
    storeValue("desktopAlerts",enabled);
    if(enabled) notificationLabel(); else $("notify").textContent="Allow notifications in browser settings";
  };
  let checking=false, lastCheck=0;
  async function check(){
    if(checking||document.hidden||!navigator.onLine) return;
    checking=true;lastCheck=Date.now();
    let failures=0;
    try{
      for(const [id,book] of Object.entries(stored("watchList",{}))){
        if(!uuid.test(id)) continue;
        try{
          const response=await fetch("/newest?id="+id);
          if(!response.ok) throw Error();
          const rows=(await response.json()).data.filter(readable);
          const key="seen-"+id,seen=stored(key,[]);
          const fresh=rows.filter(r=>!seen.includes(r.id)&&Date.parse(r.attributes.readableAt||r.attributes.publishAt)>book.since);
          if(!stored("watchList",{})[id]) continue;
          if(fresh.length){
            const items=fresh.map(r=>({title:book.title,id,number:r.attributes.chapter||"Extra"}));
            storeValue("alerts",[...items,...stored("alerts",[])].slice(0,50));
            if(stored("desktopAlerts",false)&&window.Notification?.permission==="granted"){
              navigator.serviceWorker?.getRegistration().then(reg=>reg?.showNotification(book.title,{body:"New English chapter "+items[0].number,tag:id,data:id})).catch(()=>{});
            }
          }
          storeValue(key,[...new Set([...rows.map(r=>r.id),...seen])].slice(0,100));
        }catch{failures++}
        await new Promise(r=>setTimeout(r,400));
      }
    }finally{
      checking=false;showAlerts();
      $("checkStatus").textContent=failures?"Some editions could not be checked.":"Checked at "+new Date().toLocaleTimeString();
    }
  }
  $("checkNow").onclick=check;
  showAlerts();check();setInterval(check,900000);

  const allowed=/^(shelves|yoru-books|recentBooks|lastEdition|readerPrefs|palette|samplePage|watchList|progress-[a-f0-9-]{36}|activity-[a-f0-9-]{36})$/;
  const snapshot=()=>Object.fromEntries(Object.keys(localStorage).filter(k=>allowed.test(k)).map(k=>[k,localStorage.getItem(k)]));
  const post=data=>({method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});
  let syncing=false, queued=false;
  async function sync(){
    if(syncing){queued=true;return}
    syncing=true;
    const note=$("syncState");
    try{
      const result=await fetch("/api/state",{cache:"no-store"});
      if(result.status===401) return location.reload();
      if(!result.ok) throw Error();
      const {rev,data}=await result.json();
      const mine=snapshot(), merged=stats.merge(stored("cloudBase",{}),mine,data);
      if(JSON.stringify(merged)!==JSON.stringify(data)){
        const saved=await fetch("/api/state",post({rev,data:merged}));
        if(!saved.ok) throw Error();
      }
      const changed=new Set();
      for(const [k,v] of Object.entries(merged)){
        if(!allowed.test(k)||v===mine[k]||localStorage.getItem(k)!==(mine[k]??null)) continue;
        localStorage.setItem(k,v);changed.add(k);
      }
      localStorage.setItem("cloudBase",JSON.stringify(merged));
      if(changed.has("shelves")){
        for(const k of Object.keys(shelves)) delete shelves[k];
        Object.assign(shelves,stored("shelves",{}));
      }
      if(changed.has("recentBooks")) recentBooks.splice(0,recentBooks.length,...stored("recentBooks",[]));
      if(changed.has("lastEdition")) showLast(stored("lastEdition",null));
      if(changed.has("yoru-books")){bookmarks=stored("yoru-books",[]);renderBooks();paintRail()}
      if(changed.has("palette")){theme.value=stored("palette","Violet");theme.onchange()}
      if(changed.has("samplePage")&&demo&&!reader.open){position=stored("samplePage",0);updateButton()}
      if(changed.has("readerPrefs")&&!reader.open){
        const prefs=stored("readerPrefs",{}); layout.value=prefs.mode;rtl=!!prefs.rtl;$("auto").checked=!!prefs.auto;
      }
      if(changed.has("watchList")){watchLabel();check()}
      if(changed.size&&panel.open) paint();
      if(collection.open&&changed.size) drawCollection();
      note.textContent="Synced · "+new Date().toLocaleTimeString();
    }catch{note.textContent="Sync pending. Check connection and device storage."}
    finally{syncing=false;if(queued){queued=false;setTimeout(sync,100)}}
  }
  $("syncNow").onclick=sync;
  sync();setInterval(()=>{if(!document.hidden) sync()},30000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){countPages();sync();if(Date.now()-lastCheck>900000) check()}});
  window.addEventListener("online",sync);
  document.addEventListener("stars",()=>setTimeout(sync,0));
  theme.addEventListener("change",sync);
  reader.addEventListener("close",sync);
  details.addEventListener("close",sync);
  const channel=window.BroadcastChannel?new BroadcastChannel("yoru-lock"):null;
  if(channel) channel.onmessage=()=>location.reload();
  $("logout").onclick=async()=>{
    try{
      await sync();
      const response=await fetch("/api/logout",post({}));
      if(!response.ok&&response.status!==401) throw Error();
      channel?.postMessage("lock");location.replace("/");
    }catch{$("syncState").textContent="Could not sign out. Reconnect and retry."}
  };
  window.addEventListener("pageshow",event=>{if(event.persisted) location.reload()});
  if("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(()=>{$("installInfo").textContent="Offline fallback unavailable."});
})();