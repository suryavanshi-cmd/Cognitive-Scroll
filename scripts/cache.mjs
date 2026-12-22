import { readdirSync, writeFileSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", { recursive: true })
  .filter(
    (f) =>
      /\.(js|html|png|webmanifest|woff2|css|svg)$/.test(f) && f !== "sw.js",
  )
  .map((f) => "/" + f);
const hash = createHash("sha256");
files.forEach((f) => hash.update(readFileSync("dist" + f)));
writeFileSync(
  "dist/sw.js",
  `
const key='brainscroll-${hash.digest("hex").slice(0, 12)}'
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(${JSON.stringify(files)})).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('brainscroll-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url)
 if(e.request.method!=='GET'||url.origin!==location.origin||url.pathname.startsWith('/api/'))return
 e.respondWith(caches.open(key).then(async cache=>await cache.match(e.request.mode==='navigate'?'/index.html':url.pathname)||fetch(e.request)))
})`,
);
