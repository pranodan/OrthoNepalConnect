import type { Plugin } from 'vite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
export function connectPwa(): Plugin {
 return { name:'orthonepal-pwa', apply:'build', enforce:'post', generateBundle(_options,bundle) {
  const icon=readFileSync('src/assets/connect-icon.png');
  this.emitFile({type:'asset',fileName:'connect-icon.png',source:icon});
  const manifest={name:'OrthoNepal Connect',short_name:'OrthoNepal',description:'Conference agenda, attendee engagement and event operations.',start_url:'/cloud',scope:'/',display:'standalone',background_color:'#f9f8f5',theme_color:'#176347',icons:[{src:'/connect-icon.png',sizes:`${icon.readUInt32BE(16)}x${icon.readUInt32BE(20)}`,type:'image/png',purpose:'any maskable'}]};
  this.emitFile({type:'asset',fileName:'manifest.webmanifest',source:JSON.stringify(manifest)});
  const assets=['/','/index.html','/connect-icon.png','/manifest.webmanifest',...Object.keys(bundle).filter(name=>/\.(js|css|webp|png|svg|woff2)$/.test(name)).map(name=>'/'+name)];
  const version=createHash('sha256').update(assets.join('|')).update(icon).update(JSON.stringify(manifest)).digest('hex').slice(0,12);
  const sw=`const CACHE='connect-shell-${version}';const ASSETS=${JSON.stringify(assets)};self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS))));self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('connect-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')self.skipWaiting()});self.addEventListener('fetch',event=>{const url=new URL(event.request.url);if(event.request.method!=='GET'||url.origin!==self.location.origin)return;if(url.pathname.startsWith('/api')||url.pathname.startsWith('/auth'))return;if(event.request.mode==='navigate'){event.respondWith(fetch(event.request).catch(()=>caches.match('/index.html')));return;}if(ASSETS.includes(url.pathname)){event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request)));}});`;
  this.emitFile({type:'asset',fileName:'sw.js',source:sw});
 } };
}
