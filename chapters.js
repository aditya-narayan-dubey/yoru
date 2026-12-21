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
  currentRequest?.abort();
  choices.replaceChildren();
  if (location.origin !== "http://127.0.0.1:3210") {
    notice.textContent = "Run node server.mjs and open http://127.0.0.1:3210 for online chapters.";
    return;
  }
  notice.textContent = "Choose an edition to see available chapters.";
  if (book.dex) { chapterList(book.dex,book.title); return; }
  if (book.id === 11) option("Naruto (Official Colored)",()=>chapterList("a787b10a-02d0-46c0-8236-0d01d69ad4a3","Naruto (Official Colored)"));
  function find() {
    load("find?title="+encodeURIComponent(book.title),find,({data})=>{
      notice.textContent = data.length ? "Select a matching edition" : "No editions found.";
      for (const item of data) {
        const name = item.attributes.title.en || Object.values(item.attributes.title)[0];
        option(name,()=>chapterList(item.id,name));
      }
    });
  }
  option("Find editions on MangaDex",find);
}

function chapterList(id,name,offset=0,previous=[]) {
  const retry = ()=>chapterList(id,name,offset,previous);
  load("feed?id="+id+"&offset="+offset,retry,result=>{
    const rows = previous.concat(result.data.filter(({attributes:a})=>!a.externalUrl && !a.isUnavailable && a.pages>0));
    const unique = new Map();
    for (const row of rows) {
      const key = row.attributes.chapter || row.id;
      if (!unique.has(key)) unique.set(key, row);
    }
    const list = [...unique.values()];
    const more = result.data.length && offset+result.data.length < Math.min(result.total,10000);
    const key = "progress-"+id;
    function render() {
      choices.replaceChildren();
      notice.textContent = name+" · "+(list.length ? list.length+" chapters loaded" : "No readable chapters loaded");
      let saved;
      try { saved=JSON.parse(localStorage.getItem(key)); } catch {}
      const index=list.findIndex(row=>row.id===saved?.id);
      if(index>=0) option("Continue · Ch. "+list[index].attributes.chapter+" · Page "+(saved.page+1),()=>read(index,saved.page),true);
      list.forEach(({attributes:a},i)=>option("Ch. "+(a.chapter || "Extra")+"  "+(a.title || ""),()=>read(i)));
      if(more) option("Load more chapters",()=>chapterList(id,name,offset+result.data.length,rows));
      option("Refresh list",()=>chapterList(id,name));
    }
    function read(i,page=0) {
      const row=list[i];
      load("pages?id="+row.id,()=>read(i,page),({baseUrl,chapter,urls})=>{
        if(!chapter.data.length || !baseUrl.startsWith("https://")) throw Error();
        session={key,name,edition:id,id:row.id,number:row.attributes.chapter,render,
          urls,
          next:i+1<list.length ? ()=>read(i+1) : null};
        drawOnline(page<session.urls.length ? page : 0);
        reader.showModal();
      });
      option("Back to chapters",()=>{currentRequest.abort();render();});
    }
    render();
  });
}
details.addEventListener("close",()=>currentRequest?.abort());

function drawOnline(page) {
  const s=session;
  if (!s.urls[page]) return;
  s.page=page;
  byId("caption").textContent="";
  byId("counter").textContent="Ch. "+(s.number || "Extra")+" · "+(page+1)+" / "+s.urls.length;
  byId("prev").disabled=page===0;
  byId("next").textContent=page+1<s.urls.length ? "Next →" : s.next ? "Next chapter" : "Chapters";
  byId("page").alt="Page "+(page+1);
  byId("page").onerror=()=>byId("caption").textContent="Image unavailable. Reopen this chapter to retry.";
  byId("page").src=s.urls[page];
  // Let the browser reuse the next page for five minutes.
  if (s.urls[page+1] && !navigator.connection?.saveData) {
    s.preload = new Image();
    s.preload.fetchPriority = "low";
    s.preload.src = s.urls[page+1];
  }
  rememberEdition(s);
  try {localStorage.setItem(s.key,JSON.stringify({id:s.id,page}));} catch {}
}
function advance() {
  if(session.page+1<session.urls.length) return drawOnline(session.page+1);
  session.advance=true;
  reader.close();
}
reader.addEventListener("close",()=>{
  if(!session) return;
  const old=session;
  session=null;
  byId("page").onerror=null;
  if(old.advance && old.next) old.next();
  else old.render();
});
