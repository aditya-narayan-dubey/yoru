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
