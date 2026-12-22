// Find an element by its HTML id.
const byId = id => document.getElementById(id);
const reader = document.querySelector("dialog");
const captions = [
  "At midnight, the last train came back.",
  "In the window I saw myself, a hundred years older.",
  "By dawn, I knew why the seat beside me was empty."
];
let pages = ["night.svg", "window.svg", "dawn.svg"];
let position = 0;
let demo = true;

// Only the sample page number is saved between visits.
try {
  position = Number(localStorage.getItem("samplePage")) || 0;
  if (!pages[position]) position = 0;
} catch {}

function updateButton() {
  byId("read").textContent = position ? "Continue on page " + (position + 1) + " →" : "Start reading →";
}

// All three sources use the same zero-based page index.
const view = byId("viewport");
const strip = byId("strip");
const layout = byId("layout");
const jump = byId("jump");
let current = 0, zoom = 100, rtl = false, preload = [];
const sources = () => session ? session.urls : pages;
const spread = () => layout.value === "double" ? 2 : 1;
const scrolling = () => layout.value === "scroll";

try {
  const prefs = JSON.parse(localStorage.getItem("readerPrefs"));
  if (["single","double","scroll"].includes(prefs.mode)) layout.value=prefs.mode;
  rtl=!!prefs.rtl;
  byId("auto").checked=!!prefs.auto;
} catch {}

function savePrefs() {
  try {
    localStorage.setItem("readerPrefs",JSON.stringify({mode:layout.value,rtl,auto:byId("auto").checked}));
  } catch {}
}

function progress(index) {
  current=index;
  const count=sources().length;
  const last=Math.min(index+spread(),count);
  const range=last>index+1 ? (index+1)+"–"+last : index+1;
  byId("counter").textContent=(session ? "Ch. "+(session.number || "Extra")+" · " : "")+range+" / "+count;
  jump.max=count;
  jump.value=index+1;
  jump.disabled=count===1;
  byId("prev").disabled=index===0;
  byId("next").textContent=last<count ? "Next" : !session ? "Finish" : session.next ? "Next chapter" : "Chapters";
  if(session) {
    session.page=index;
    if(!session.local && !session.key.startsWith("komga-")) rememberEdition(session);
    try {localStorage.setItem(session.key,JSON.stringify({id:session.id,page:index}));} catch {}
  } else {
    position=index;
    if(demo) try {localStorage.setItem("samplePage",index);} catch {}
    updateButton();
  }
  // Keep a small look-ahead window for page turns.
  preload=[];
  if(session && !scrolling() && !navigator.connection?.saveData) {
    for(const url of session.urls.slice(last,last+2)){
      const img=new Image();
      img.fetchPriority="low";
      img.src=url;
      preload.push(img);
    }
  }
}

function makePage(index) {
  const frame=document.createElement("figure");
  const image=new Image();
  image.alt="Page "+(index+1);
  image.decoding="async";
  if(scrolling() && Math.abs(index-current)>1) image.loading="lazy";
  image.onerror=()=>{
    const retry=document.createElement("button");
    retry.textContent="Retry page "+(index+1);
    retry.onclick=()=>frame.replaceWith(makePage(index));
    frame.replaceChildren(retry);
  };
  image.src=sources()[index];
  frame.append(image);
  if(!session && demo) {
    const caption=document.createElement("figcaption");
    caption.textContent=captions[index];
    frame.append(caption);
  }
  return frame;
}

function go(index, rebuild=false) {
  if(!sources()[index]) return;
  progress(index);
  strip.className=layout.value;
  strip.style.width=zoom+"%";
  strip.style.setProperty("--fit",zoom*0.74+"dvh");
  strip.style.setProperty("--limit",zoom*9+"px");
  strip.style.flexDirection=rtl && !scrolling() ? "row-reverse" : "";
  byId("rtl").setAttribute("aria-pressed",rtl);
  reader.querySelector("nav").dir=rtl ? "rtl" : "ltr";
  byId("autoLabel").hidden=!(scrolling() && session?.next);
  byId("scale").textContent=zoom+"%";
  byId("smaller").disabled=zoom<=50;
  byId("larger").disabled=zoom>=250;
  if(scrolling()) {
    if(rebuild) strip.replaceChildren(...sources().map((_,i)=>makePage(i)));
    view.scrollTop=strip.children[index].offsetTop;
  } else {
    strip.replaceChildren(...sources().slice(index,index+spread()).map((_,i)=>makePage(index+i)));
    view.scrollTop=0;
  }
  view.scrollLeft=rtl ? view.scrollWidth : 0;
}

function openReader(page=position) {
  reader.showModal();
  go(sources()[page] ? page : 0,true);
}
function nextPage() {
  if(current+spread()<sources().length) return go(current+spread());
  if(session) session.advance=true;
  else { position=0; if(demo) try {localStorage.setItem("samplePage","0")} catch {} updateButton(); }
  reader.close();
}

byId("read").onclick=()=>openReader();
byId("close").onclick=()=>reader.close();
byId("prev").onclick=()=>go(Math.max(0,current-spread()));
byId("next").onclick=nextPage;
jump.oninput=()=>go(Number(jump.value)-1);
layout.onchange=()=>{ savePrefs(); go(current,true); };
byId("auto").onchange=savePrefs;
byId("rtl").onclick=()=>{ rtl=!rtl; savePrefs(); go(current); };
function resize(value) {
  zoom=value;
  go(current);
}
byId("smaller").onclick=()=>resize(zoom-25);
byId("larger").onclick=()=>resize(zoom+25);
byId("scale").onclick=()=>resize(100);
byId("full").hidden=!document.fullscreenEnabled;
let ownsFullscreen=false;
byId("full").onclick=async()=>{
  try {
    if(document.fullscreenElement) await document.exitFullscreen();
    else { await document.documentElement.requestFullscreen(); ownsFullscreen=true; }
  } catch { byId("full").textContent="Unavailable"; }
};
document.addEventListener("fullscreenchange",()=>{
  byId("full").textContent=document.fullscreenElement ? "Exit fullscreen" : "Fullscreen";
  if(!document.fullscreenElement) ownsFullscreen=false;
});
reader.addEventListener("close",()=>{
  strip.replaceChildren();
  preload=[];
  if(ownsFullscreen && document.fullscreenElement) document.exitFullscreen().catch(()=>{});
});
reader.onkeydown=e=>{
  if(e.target.matches("select,input") || !["ArrowLeft","ArrowRight"].includes(e.key)) return;
  e.preventDefault();
  if((e.key==="ArrowRight")!==rtl) nextPage();
  else byId("prev").click();
};

// Record the visible page without rebuilding the scroll strip.
view.onscroll=()=>{
  if(!reader.open || !scrolling()) return;
  const mark=view.scrollTop+view.clientHeight*0.35;
  if(view.scrollTop>0 && view.scrollTop+view.clientHeight>=view.scrollHeight-2) {
    if(current!==sources().length-1) progress(sources().length-1);
    return;
  }
  let index=0;
  while(index+1<strip.children.length && strip.children[index+1].offsetTop<=mark) index++;
  if(index!==current) progress(index);
};
function atEnd(){
  return scrolling() && session?.next && byId("auto").checked &&
    view.scrollTop+view.clientHeight>=view.scrollHeight-2 &&
    strip.lastElementChild?.querySelector("img")?.naturalWidth;
}
// Require a further downward gesture at the end, so loading cannot skip a page.
function onward(){
  if(!atEnd()) return;
  progress(sources().length-1);
  nextPage();
}
view.addEventListener("wheel",e=>{if(e.deltaY>0) onward();},{passive:true});
let startY;
view.ontouchstart=e=>{startY=atEnd()?e.touches[0].clientY:null;};
view.ontouchend=e=>{if(startY!==null && startY-e.changedTouches[0].clientY>36) onward();};
// Object URLs let the browser display local images without uploading them.
byId("add").onclick = () => byId("files").click();
byId("files").onchange = async event => {
  let files = Array.from(event.target.files);
  if (!files.length) return;
  event.target.value="";
  if(files.some(f=>/\.(cbz|zip|pdf)$/i.test(f.name)) && files.length>1) return alert("Select only one archive or PDF.");
  if(/\.pdf$/i.test(files[0].name)){
    const url=URL.createObjectURL(new Blob([files[0]],{type:"application/pdf"}));
    const box=byId("pdfBox");
    byId("pdfFrame").src=url;
    byId("pdfClose").onclick=()=>box.close();
    box.onclose=()=>{ byId("pdfFrame").src="about:blank"; URL.revokeObjectURL(url); };
    box.showModal();
    return;
  }
  if(/\.(cbz|zip)$/i.test(files[0].name)){
    try { files=await archivePages(files[0]); }
    catch(error) { return alert("Cannot open archive. "+error.message); }
  }
  files=files.filter(f=>/\.(jpe?g|png|webp)$/i.test(f.name));
  if(!files.length) return alert("Choose image pages, a CBZ, ZIP or PDF.");
  files.sort((a,b) => a.name.localeCompare(b.name, "en", {numeric:true}));
  if (!demo) pages.forEach(url => URL.revokeObjectURL(url));
  pages = files.map(file => URL.createObjectURL(file));
  demo = false;
  position = 0;
  byId("title").textContent = "Local pages";
  byId("tag").textContent = "ON THIS DEVICE";
  byId("description").textContent = files.length + " pages selected. Reload to return to the sample.";
  document.querySelector("main img").src = pages[0];
  document.querySelector("main img").alt = "First selected page";
  event.target.value = "";
  openReader();
};
updateButton();
