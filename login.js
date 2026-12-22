const form=document.querySelector("form"), input=form.querySelector("input"), button=form.querySelector("button");
const setup=button.textContent.startsWith("Create");
if(setup){
  input.autocomplete="new-password";
  document.querySelector("#hint").textContent="First visit on this computer. Choose a unique passphrase of at least 14 characters and save it in your password manager.";
}
form.onsubmit=async event=>{
  event.preventDefault();
  button.disabled=true;
  const note=form.querySelector("[role=status]");
  try{
    const response=await fetch("/api/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:input.value,setup})});
    input.value="";
    if(response.ok) return location.reload();
    note.textContent=response.status===429?"Wait a minute before trying again.":"Unable to sign in. Check your password.";
  }catch{note.textContent="Server unavailable."}
  finally{button.disabled=false}
};