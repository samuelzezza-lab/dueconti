function sameOriginUrl(value,fallback){
  if(typeof value!=="string"||!value.trim())return fallback;
  try{const parsed=new URL(value,self.location.origin);return parsed.origin===self.location.origin?parsed.href:fallback;}catch{return fallback;}
}
self.addEventListener("push",event=>{
  let payload={};
  try{payload=event.data?event.data.json():{};}catch{}
  const title=typeof payload.title==="string"&&payload.title.trim()?payload.title.trim().slice(0,120):"Portale Italia";
  const options={
    body:typeof payload.body==="string"?payload.body.slice(0,600):"Hai un nuovo aggiornamento.",
    icon:sameOriginUrl(payload.icon,"/icon.svg"),
    badge:sameOriginUrl(payload.badge,"/icon.svg"),
    tag:typeof payload.tag==="string"?payload.tag.slice(0,128):"portale-italia",
    data:{url:sameOriginUrl(payload.data&&payload.data.url,"/")}
  };
  event.waitUntil(self.registration.showNotification(title,options));
});
self.addEventListener("notificationclick",event=>{
  event.notification.close();
  const target=sameOriginUrl(event.notification.data&&event.notification.data.url,"/");
  event.waitUntil((async()=>{
    const list=await clients.matchAll({type:"window",includeUncontrolled:true});
    for(const client of list){
      let sameOrigin=false;
      try{sameOrigin=new URL(client.url).origin===self.location.origin;}catch{}
      if(!sameOrigin)continue;
      try{
        const navigated=typeof client.navigate==="function"?await client.navigate(target):client;
        await (navigated||client).focus();
        return;
      }catch{
        // If an existing tab cannot navigate, fall back to opening a fresh one.
      }
    }
    try{await clients.openWindow(target);}catch{}
  })());
});
