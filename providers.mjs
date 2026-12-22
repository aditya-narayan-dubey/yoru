// Public directory links only. No session, page images or subscriber content.
const viz=new Set(["naruto","one-piece","bleach","jujutsu-kaisen","chainsaw-man","demon-slayer-kimetsu-no-yaiba","my-hero-academia","one-punch-man","death-note","hunter-x-hunter"]);
export async function directory(key) {
  const tapas=key==="solo-leveling";
  if(!tapas && !viz.has(key)) return null;
  const home=tapas?"https://tapas.io/series/solo-leveling-comic/info":"https://www.viz.com/shonenjump/chapters/"+key;
  const response=await fetch(home,{signal:AbortSignal.timeout(18000)});
  if(!response.ok) throw Error();
  const html=await response.text();
 }
