import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
const files=fs.readdirSync("dist/assets").map(n=>"/assets/"+n);
const version=crypto.createHash("sha256").update(files.join("|")).digest("hex").slice(0,12);
const urls=["/","/favicon.svg","/manifest.webmanifest","/icon-192.png","/icon-512.png",...files];
fs.writeFileSync("dist/sw.js",`const CACHE="elevate-shell-${version}";const FILES=${JSON.stringify(urls)};
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("elevate-shell-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{const u=new URL(event.request.url);if(event.request.method!=="GET"||u.origin!==self.location.origin||u.pathname.startsWith("/api/")||u.pathname.startsWith("/cdn-cgi/"))return;
if(event.request.mode==="navigate"){event.respondWith(fetch(event.request).catch(()=>caches.match("/")));return;}
if(FILES.includes(u.pathname))event.respondWith(caches.match(event.request).then(r=>r||fetch(event.request)));});`);
