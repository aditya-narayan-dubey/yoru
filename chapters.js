// The sample and local reader keep their own page position.
let session = null;
let currentRequest;
const notice = byId("notice");
const choices = byId("choices");

function option(label, action, resume=false) {
  const button = document.createElement("button");
  button.textContent = label;
  button.onclick = action;
  if (resume) button.className = "resume";
  choices.append(button);
}

async function load(path, retry, display) {
  byId("chapterTools").hidden=true;
  currentRequest?.abort();
  const controller = currentRequest = new AbortController();
  choices.replaceChildren();
  notice.textContent = "Loading…";
  try {
    const response = await fetch("/"+path,{signal:controller.signal});
    if (!response.ok) throw Error();
    const data = await response.json();
    if (!controller.signal.aborted) display(data);
  } catch {
    if (controller.signal.aborted) return;
    notice.textContent = "Could not reach MangaDex. Try again in a moment.";
    option("Retry",retry);
  }
}

function prepareChapters(book) {
  byId("chapterQuery").value="";
  byId("coverage").dataset.id="";
  for(const el of ["coverage","outlets","editions"]) byId(el).replaceChildren();
  const known=book.dex || staffCovers[book.id]?.split("/")[2] || library.find(b=>b.id===book.id)?.dex;
  requestProfile(known,book);
  byId("chapterTools").hidden=true;
  currentRequest?.abort();
  choices.replaceChildren();
  if (location.origin !== "http://127.0.0.1:3210") {
    notice.textContent = "Run node server.mjs and open http://127.0.0.1:3210 for online chapters.";
    return;
  }
  notice.textContent = "Choose an edition to see available chapters.";
  if (book.dex) { chapterList(book.dex,book.title); return; }
  if(known && book.id!==11) option("View English chapters",()=>chapterList(known,book.title));
  if (book.id === 11) option("Naruto (Official Colored)",()=>chapterList("a787b10a-02d0-46c0-8236-0d01d69ad4a3","Naruto (Official Colored)"));
  function find() {
    load("find?title="+encodeURIComponent(book.title),find,({data})=>{
      byId("coverage").dataset.id="";
      for(const el of ["coverage","outlets","editions"]) byId(el).replaceChildren();
      notice.textContent = data.length ? "Select a matching edition" : "No editions found.";
      for (const item of data) {
        const name = item.attributes.title.en || Object.values(item.attributes.title)[0];
        option(name,()=>{
          requestProfile(item.id,book);
          chapterList(item.id,name);
        });
      }
    });
  }
  option("Find editions on MangaDex",find);
}

function chapterList(id,name,offset=0,previous=[]) {
  byId("coverage").dataset.id=id;
  const retry = ()=>chapterList(id,name,offset,previous);
  load("feed?id="+id+"&offset="+offset,retry,result=>{
    const rows = previous.concat(result.data);
    const unique = new Map();
    for (const row of rows.filter(readable)) {
      const key = row.attributes.chapter || row.id;
      if (!unique.has(key)) unique.set(key, row);
    }
    const list = [...unique.values()];
    const more = result.data.length && offset+result.data.length < Math.min(result.total,10000);
    const key = "progress-"+id;
    summaries.set(id,{list,more,rows});
    displayCoverage(id);
    const search=byId("chapterQuery");
    const order=byId("order");
    let reverse=false;
    function render() {
      byId("chapterTools").hidden=!list.length;
      search.oninput=render;
      order.textContent=reverse ? "Lowest first" : "Highest first";
      order.onclick=()=>{reverse=!reverse;render();};
      choices.replaceChildren();
      notice.textContent = name+" · "+(list.length ? list.length+" chapters loaded" : "No English pages hosted for this edition");
      let saved;
      try { saved=JSON.parse(localStorage.getItem(key)); } catch {}
      const index=list.findIndex(row=>row.id===saved?.id);
      if(index>=0) option("Continue · Ch. "+list[index].attributes.chapter+" · Page "+(saved.page+1),()=>read(index,saved.page),true);
      const term=search.value.trim().toLowerCase();
      const matches=list.map((row,i)=>({a:row.attributes,i})).filter(({a})=>
        !term || (/^\d+(\.\d+)?$/.test(term) ? a.chapter===term :
        (a.title||"").toLowerCase().includes(term)));
      if(term) notice.textContent=matches.length+" matches in "+list.length+" loaded chapters";
      if(reverse) matches.reverse();
      for(const {a,i} of matches) option("Ch. "+(a.chapter || "Extra")+"  "+(a.title || ""),()=>read(i));
      choices.scrollTop=0;
      if(more) option("Load more chapters",()=>chapterList(id,name,offset+result.data.length,rows));
      option("Refresh list",()=>chapterList(id,name));
    }
    function read(i,page=0) {
      const row=list[i];
      load("pages?id="+row.id,()=>read(i,page),({baseUrl,chapter,urls})=>{
        if(!chapter.data.length || !baseUrl.startsWith("https://")) throw Error();
        session={key,name,edition:id,id:row.id,number:row.attributes.chapter,render,
          urls,
          next:adjacent(row,list[i+1]) ? ()=>read(i+1) : null};
        openReader(page);
      });
      option("Back to chapters",()=>{currentRequest.abort();render();});
    }
    render();
  });
}
details.addEventListener("close",()=>currentRequest?.abort());

reader.addEventListener("close",()=>{
  if(!session) return;
  const old=session;
  session=null;
  if(old.advance && old.next) old.next();
  else old.render();
});
