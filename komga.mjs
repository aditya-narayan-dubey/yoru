// Local Komga only. Credentials never go to the browser.
import {readFile} from "node:fs/promises";
export async function komga(url,res) {
  const json=items=>res.writeHead(200,{"Content-Type":"application/json","Cache-Control":"no-store"}).end(JSON.stringify(items));
  let config;
  try { config=JSON.parse(await readFile(new URL("./private/komga.json",import.meta.url),"utf8")); }
  catch(error){ if(error.code==="ENOENT") return json([]); throw error; }
  const edition=url.searchParams.get("edition");
  const series=config.series?.[edition];
  if(typeof series!=="string" || !/^[a-zA-Z0-9_-]+$/.test(series)) return json([]);
  const port=config.port??25600;
  if(!Number.isInteger(port)||port<1||port>65535||!config.apiKey) throw Error();
}
