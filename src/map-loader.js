(()=> {
"use strict";
const loadScript=urls=>new Promise(resolve=>{
 const attempt=index=>{
  if(index>=urls.length){resolve(false);return;}
  const script=document.createElement("script");script.src=urls[index];script.async=false;
  let settled=false;
  const timer=setTimeout(()=>{if(settled)return;settled=true;script.remove();attempt(index+1);},2500);
  script.onload=()=>{if(settled)return;settled=true;clearTimeout(timer);resolve(true);};
  script.onerror=()=>{if(settled)return;settled=true;clearTimeout(timer);script.remove();attempt(index+1);};
  document.head.append(script);
 };
 attempt(0);
});
const loadStyle=urls=>new Promise(resolve=>{
 const attempt=index=>{
  if(index>=urls.length){resolve(false);return;}
  const link=document.createElement("link");link.rel="stylesheet";link.href=urls[index];
  let settled=false;
  const timer=setTimeout(()=>{if(settled)return;settled=true;link.remove();attempt(index+1);},1800);
  link.onload=()=>{if(settled)return;settled=true;clearTimeout(timer);resolve(true);};
  link.onerror=()=>{if(settled)return;settled=true;clearTimeout(timer);link.remove();attempt(index+1);};
  document.head.append(link);
 };
 attempt(0);
});
window.__prezzoMapLibraryReady=(async()=>{
 loadStyle(["https://unpkg.com/leaflet@1.9.4/dist/leaflet.css","https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css","https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css"]);
 const loaded=await loadScript(["https://unpkg.com/leaflet@1.9.4/dist/leaflet.js","https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js","https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js"]);
 if(!loaded||!window.L)return false;
 loadStyle(["https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.css","https://cdn.jsdelivr.net/npm/leaflet.markercluster@1.5.3/dist/MarkerCluster.css","https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/MarkerCluster.css"]);
 loadStyle(["https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.Default.css","https://cdn.jsdelivr.net/npm/leaflet.markercluster@1.5.3/dist/MarkerCluster.Default.css","https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/MarkerCluster.Default.css"]);
 await loadScript(["https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js","https://cdn.jsdelivr.net/npm/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js","https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/leaflet.markercluster.js"]);
 return true;
})();
})();