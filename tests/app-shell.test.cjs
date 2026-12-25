const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file));
const html = read("index.html").toString();
const manifest = JSON.parse(read("manifest.webmanifest"));
const exists = file => fs.existsSync(path.join(root, file));
assert.equal(manifest.display, "standalone");
assert.equal(manifest.scope, "./");
assert.ok(exists(manifest.start_url));
assert.ok(html.includes('rel="manifest" href="manifest.webmanifest"'));
assert.ok(html.includes('rel="icon" href="favicon.ico"'));
assert.ok(html.includes('rel="apple-touch-icon"'));
const ico=read("favicon.ico");
assert.equal(ico.readUInt16LE(2), 1);
assert.equal(ico.readUInt16LE(4), 3);
for (const icon of manifest.icons) {
  const png=read(icon.src);
  const [width,height]=icon.sizes.split("x").map(Number);
  assert.equal(png.readUInt32BE(16),width);
  assert.equal(png.readUInt32BE(20),height);
}
assert.ok(manifest.icons.some(icon => icon.purpose === "maskable"));
for (const match of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
  assert.ok(exists(match[1]), "Missing HTML dependency: "+match[1]);
}
(async () => {
  const scope="https://example.test/game/";
  const handlers={};
  let installedFiles=[], deleted=[], claimed=false;
  const responses=new Map();
  const cache={
    addAll:async files => {installedFiles=Array.from(files);for(const file of installedFiles) assert.ok(exists(file),"Missing offline asset: "+file)},
    match:async request => {
      const key=typeof request==="string"?request:request.url;
      return responses.get(key)?.clone();
    }
  };
  const caches={
    open:async () => cache,
    keys:async () => ["unrelated-app","blood-honor-shell:"+scope+":v1.0.0","blood-honor-shell:"+scope+":v1.7.0"],
    delete:async key => {deleted.push(key);return true;}
  };
  vm.runInNewContext(read("sw.js").toString(),{
    self:{registration:{scope},clients:{claim:async()=>{claimed=true}},addEventListener:(name,fn)=>handlers[name]=fn},
    caches, URL, Request, Response, fetch:async()=>{throw Error("network offline")}
  });
  let wait;
  handlers.install({waitUntil:p=>wait=p});await wait;
  assert.ok(installedFiles.includes("./assets/mission-plan.png"));
  assert.ok(installedFiles.includes("./assets/fusion-underscore.mp3"));
  assert.ok(installedFiles.includes("./assets/battle-score.mp3"));
  for(const file of fs.readdirSync(path.join(root,"assets/sfx")))assert.ok(installedFiles.includes("./assets/sfx/"+file));
  handlers.activate({waitUntil:p=>wait=p});await wait;
  assert.deepEqual(deleted,["blood-honor-shell:"+scope+":v1.0.0"]);
  assert.ok(claimed);
  responses.set(scope+"index.html",new Response("offline game page"));
  let response;
  handlers.fetch({request:{url:scope+"index.html",method:"GET",mode:"navigate",headers:new Headers()},respondWith:p=>response=p});
  assert.equal(await (await response).text(),"offline game page");
  responses.set(scope+"assets/fusion-underscore.mp3",new Response(Uint8Array.from([1,2,3,4,5]),{headers:{"Content-Type":"audio/mpeg"}}));
  handlers.fetch({request:new Request(scope+"assets/fusion-underscore.mp3",{headers:{range:"bytes=1-3"}}),respondWith:p=>response=p});
  const partial=await response;
  assert.equal(partial.status,206);
  assert.equal(partial.headers.get("Content-Range"),"bytes 1-3/5");
  assert.deepEqual(Array.from(new Uint8Array(await partial.arrayBuffer())),[2,3,4]);
  console.log("App-shell tests passed: favicon, manifest assets, offline shell, cache isolation and audio range requests.");
})().catch(error=>{console.error(error);process.exitCode=1;});
