self.addEventListener("push",event=>{
  let payload={};
  try{payload=event.data?event.data.json():{};}catch{}
  const title=typeof payload.title==="string"?payload.title:"Portale Italia";
  const options={
    body:typeof payload.body==="string"?payload.body:"Hai un nuovo aggiornamento.",
    icon:typeof payload.icon==="string"?payload.icon:"/icon.svg",
    badge:typeof payload.badge==="string"?payload.badge:"/icon.svg",
    tag:typeof payload.tag==="string"?payload.tag:"portale-italia",
    data:payload.data&&typeof payload.data==="object"?payload.data:{url:"/"}
  };
  event.waitUntil(self.registration.showNotification(title,options));
});
self.addEventListener("notificationclick",event=>{
  event.notification.close();
  const raw=event.notification.data&&typeof event.notification.data.url==="string"?event.notification.data.url:"/";
  let target=self.location.origin+"/";
  try{
    const parsedTarget=new URL(raw,self.location.origin);
    if(parsedTarget.origin===self.location.origin)target=parsedTarget.href;
  }catch{
    // Un URL non valido non deve interrompere l'apertura della notifica.
  }
  event.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(async list=>{
    for(const client of list){
      let sameOrigin=false;
      try{sameOrigin=new URL(client.url).origin===self.location.origin;}catch{}
      if(sameOrigin){
        if("navigate" in client)await client.navigate(target);
        return client.focus();
      }
    }
    return clients.openWindow(target);
  }));
});