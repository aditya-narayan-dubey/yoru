const publisherKeys=new Map([
  [11,"naruto"],[13,"one-piece"],[12,"bleach"],[113138,"jujutsu-kaisen"],
  [116778,"chainsaw-man"],[75989,"my-hero-academia"],[44347,"one-punch-man"],
  [21,"death-note"],[26,"hunter-x-hunter"],[121496,"solo-leveling"],
  ["789642f8-ca89-4e4e-8f7b-eee4d17ea08b","demon-slayer-kimetsu-no-yaiba"]
]);
let selectedSource;
function connectSources(book) {
  const edition=book.dex || staffCovers[book.id]?.split("/")[2] || library.find(b=>b.id===book.id)?.dex || String(book.id);
  const match=library.find(b=>b.dex===edition);
  const key=publisherKeys.get(book.id) || publisherKeys.get(match?.id) ||
    publisherKeys.get(Number(Object.keys(staffCovers).find(k=>staffCovers[k].includes(edition)))) ||
    (edition==="6b1eb93e-473a-4ab3-9922-1a66d2a29a4a"?"naruto":null);
  selectedSource={edition,book};
  publisherPanel(key);
  personalPanel(selectedSource);
  komgaPanel(selectedSource);
}

function external(label,url) {
  const link=document.createElement("a");
  link.textContent=label+" ↗";
  link.href=url;
  link.target="_blank";
  link.rel="noopener noreferrer";
  return link;
}

async function publisherPanel(key) {
  const area=byId("publishers");
  area.replaceChildren();
  if(!key) return;
  const tapas=key==="solo-leveling";
  const name=tapas?"Tapas":"VIZ";
  const home=tapas?"https://tapas.io/series/solo-leveling-comic/info":"https://www.viz.com/shonenjump/chapters/"+key;
  const label=document.createElement("small");
  label.textContent="OFFICIAL READERS · EXTERNAL";
  const note=document.createElement("p");
  note.textContent="Opens on the publisher’s site. Region, sign-in and payment rules may apply.";
  const links=document.createElement("div");
  links.append(external(name+" index",home));
  if(tapas) links.append(external("Tappytoon","https://www.tappytoon.com/en/book/solo-leveling-official"));
  const status=document.createElement("p");
  status.textContent="Checking "+name+" listings…";
  area.append(label,note,links,status);
  try {
    const res=await fetch("/directory?series="+key);
    if(!res.ok) throw Error();
    const rows=await res.json();
    if(!rows.length) throw Error();
    const unit=tapas?"Episode":"Chapter";
    status.textContent=rows.length+" "+name+" listings"+(tapas?" · Preview list only. Episode numbering may differ.":" · Standard edition");
    const select=document.createElement("select");
    select.setAttribute("aria-label",name+" "+unit);
    for(const [num,url] of rows) select.add(new Option(unit+" "+num,url));
    const go=external("Open on "+name,select.value);
    select.onchange=()=>{go.href=select.value;};
    links.prepend(select,go);
  } catch {status.textContent="Listings unavailable. Try the publisher index.";}
}

// Store personal archives as blobs indexed by edition and chapter.
let database;
function localDB() {
  if(!database) database=new Promise((resolve,reject)=>{
    const request=indexedDB.open("yoru-private",1);
    request.onupgradeneeded=()=>request.result.createObjectStore("archives");
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
  return database;
}
async function transact(mode,fn) {
  const db=await localDB();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction("archives",mode);
    const result=fn(tx.objectStore("archives"));
    tx.oncomplete=()=>resolve(result.result);
    tx.onabort=()=>reject(tx.error);
  });
}
async function personalPanel(source) {
  const {edition,book}=source;
  const panel=byId("localShelf");
  const note=byId("fileNote");
  const box=byId("copies");
  const input=byId("localNumber");
  const picker=byId("archive");
  const progressKey="personal-"+edition;
  panel.open=false;
  input.value="";
  note.textContent="";
  box.replaceChildren();
  let chapters=[];
  async function paint(){
    const keys=await transact("readonly",store=>store.getAllKeys(IDBKeyRange.bound([edition,0],[edition,Number.MAX_SAFE_INTEGER])));
    if(source!==selectedSource) return;
    chapters=keys.map(k=>k[1]);
    if(chapters.length) panel.open=true;
    box.replaceChildren();
    const saved=stored(progressKey,{}) || {};
    for(const n of chapters) {
      const row=document.createElement("div");
      const read=document.createElement("button");
      const resume=saved.id===n ? saved.page : 0;
      read.textContent="Read Ch. "+n+(resume?" · Page "+(resume+1):"");
      read.onclick=()=>openCopy(n,resume);
      const remove=document.createElement("button");
      remove.textContent="Remove";
      remove.onclick=async()=>{
        if(!confirm("Remove the saved copy of chapter "+n+" from this browser?")) return;
        await transact("readwrite",store=>store.delete([edition,n]));
        if(saved.id===n) try {localStorage.removeItem(progressKey);} catch {}
        await paint();
      };
      row.append(read,remove);
      box.append(row);
    }
  }
  async function openCopy(n,page=0) {
    try {
      const file=await transact("readonly",store=>store.get([edition,n]));
      const images=await archivePages(file);
      if(source!==selectedSource || !details.open || reader.open) return;
      images.sort((a,b)=>a.name.localeCompare(b.name,"en",{numeric:true}));
      const next=chapters[chapters.indexOf(n)+1];
      session={local:true,key:progressKey,name:book.title,edition,id:n,number:n,
        urls:images.map(f=>URL.createObjectURL(f)),render:paint,
        next:next<=Math.floor(n)+1?()=>openCopy(next):null};
      openReader(page);
    } catch {note.textContent="Could not open this archive.";}
  }
  byId("attach").onclick=()=>{
    if(!input.value || !input.checkValidity() || input.valueAsNumber>Number.MAX_SAFE_INTEGER) {
      note.textContent="Enter a chapter number first.";
      input.focus();
      return;
    }
    const n=input.valueAsNumber;
    if(chapters.includes(n)) {note.textContent="Remove the existing copy before replacing it.";return;}
    picker.onchange=async()=>{
      const file=picker.files[0];
      picker.value="";
      if(!file) return;
      try {
        note.textContent="Checking archive…";
        await archivePages(file);
        await transact("readwrite",store=>store.add(file,[edition,n]));
        if(source!==selectedSource) return;
        note.textContent="Chapter "+n+" saved on this device.";
        await paint();
      } catch {if(source===selectedSource) note.textContent="Could not save. Check the archive and free browser storage.";}
    };
    picker.click();
  };
  try {await paint();} catch {note.textContent="Browser storage unavailable.";}
}

async function komgaPanel(source){
  const area=byId("komgaBooks");
  area.replaceChildren();
  const {edition,book}=source;
  const path="/komga?edition="+encodeURIComponent(edition);
  try {
    const res=await fetch(path);
    if(!res.ok) throw Error();
    const books=await res.json();
    if(source!==selectedSource || !books.length) return;
    const key="komga-"+edition;
    function render(){
      area.replaceChildren();
      const heading=document.createElement("small");
      heading.textContent="KOMGA · MY SERVER";
      area.append(heading);
      const saved=stored(key,{})||{};
      for(const item of books) {
        const button=document.createElement("button");
        const resume=saved.id===item.id ? saved.page : 0;
        button.textContent=item.title+" · "+item.pages+" pages"+(resume?" · Continue p. "+(resume+1):"");
        button.onclick=()=>{
          const urls=Array.from({length:item.pages},(_,i)=>path+"&book="+encodeURIComponent(item.id)+"&page="+(i+1));
          session={key,edition,id:item.id,name:book.title,number:item.number,urls,render,next:null};
          openReader(resume);
        };
        area.append(button);
      }
    }
    render();
  } catch {
    if(source===selectedSource) area.textContent="Komga unavailable. Check the local server and private configuration.";
  }
}
