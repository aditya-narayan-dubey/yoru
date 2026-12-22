// Shared by the browser and the regression tests.
globalThis.YoruStats = (() => {
  function dateKey(d) {
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
  }
  function totals(logs,now=new Date()) {
    const days={}, result={pages:0,seconds:0,streak:0,best:0,days};
    for(const log of logs) for(const [day,item] of Object.entries(log)) {
      if(!item.pages) continue;
      days[day]=(days[day]||0)+item.pages;
      result.pages+=item.pages;
      result.seconds+=item.seconds||0;
    }
    let run=0,last;
    for(const day of Object.keys(days).sort()) {
      const stamp=Date.parse(day);
      run=stamp-last===86400000 ? run+1 : 1;
      last=stamp;
      result.best=Math.max(result.best,run);
    }
    const cursor=new Date(now);
    if(!days[dateKey(cursor)]) cursor.setDate(cursor.getDate()-1);
    while(days[dateKey(cursor)]) {
      result.streak++;
      cursor.setDate(cursor.getDate()-1);
    }
    return result;
  }
  function recommend(list,signals) {
    const genres=new Map(), seen=new Set();
    for(const [book,weight] of signals) {
      if(!book) continue;
      seen.add(String(book.id)); if(book.dex) seen.add(book.dex);
      seen.add(book.title);
      for(const g of book.genres||[]) genres.set(g,(genres.get(g)||0)+weight);
    }
    return list.filter(b=>!seen.has(String(b.id))&&!seen.has(b.dex)&&!seen.has(b.title))
      .map(b=>[b,b.genres.reduce((sum,g)=>sum+(genres.get(g)||0),0)/Math.sqrt(1+b.genres.length)])
      .filter(([,score])=>score>0).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([b])=>b);
  }
  // Merge independent edits, including removals, against this browser's last successful sync.
  function merge(base,local,cloud) {
    const out={...cloud};
    for(const [key,value] of Object.entries(local)) {
      if(value===base[key]) continue;
      if(!cloud[key]||base[key]===cloud[key]) { out[key]=value; continue; }
      if(["shelves","watchList","yoru-books"].includes(key)) {
        const unpack=s=>key==="yoru-books"?Object.fromEntries(JSON.parse(s||"[]").map(b=>[String(b.id),b])):JSON.parse(s||"{}");
        const before=unpack(base[key]), mine=unpack(value), both=unpack(cloud[key]);
        for(const id of new Set([...Object.keys(before),...Object.keys(mine)])) {
          if(JSON.stringify(before[id])===JSON.stringify(mine[id])) continue;
          if(Object.hasOwn(mine,id)) both[id]=mine[id]; else delete both[id];
        }
        out[key]=JSON.stringify(key==="yoru-books"?Object.values(both):both);
      } else if(key==="recentBooks") {
        const rows=[...JSON.parse(value),...JSON.parse(cloud[key])].sort((a,b)=>b.when-a.when);
        out[key]=JSON.stringify(rows.filter((b,i)=>rows.findIndex(x=>x.dex===b.dex)===i).slice(0,60));
      } else if(base[key]!==undefined||key.startsWith("activity-")) out[key]=value;
    }
    return out;
  }
  return {dateKey,totals,recommend,merge};
})();