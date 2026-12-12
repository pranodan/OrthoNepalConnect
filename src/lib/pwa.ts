import { toast } from 'sonner';
export function registerPwa() {
 if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
 window.addEventListener('load',() => { void navigator.serviceWorker.register('/sw.js',{scope:'/'}).then(registration => {
  function notify() { if (!registration.waiting) return; toast('An app update is available.',{duration:Infinity,action:{label:'Update safely',onClick:()=>{ registration.waiting?.postMessage({type:'SKIP_WAITING'}); navigator.serviceWorker.addEventListener('controllerchange',()=>window.location.reload(),{once:true}); }}}); }
  notify(); registration.addEventListener('updatefound',() => { registration.installing?.addEventListener('statechange',notify); });
 },() => toast.error('Offline installation unavailable. The online app remains usable.')); });
}
