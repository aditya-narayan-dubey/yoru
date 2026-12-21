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
