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
