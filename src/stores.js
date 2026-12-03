(() => {
  const mapRoot = document.getElementById("store-map");
  if (!mapRoot) return;
  const status = document.getElementById("stores-status");
  const list = document.getElementById("stores-list");
  const cityInput = document.getElementById("store-place");
  const searchBtn = document.getElementById("store-search");
  const locateBtn = document.getElementById("store-locate");
  const radiusInput = document.getElementById("store-radius");
  let map, markers, userMarker, activePosition;
  const say = (message, kind = "") => { status.textContent = message; status.className = "stores-status" + (kind ? " " + kind : ""); };
  const distance = (a, b) => { const r=6371, rad=n=>n*Math.PI/180, dLat=rad(b.lat-a.lat), dLon=rad(b.lon-a.lon), x=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLon/2)**2; return 2*r*Math.asin(Math.sqrt(x)); };
  const initMap = position => {
    if (!map) { map=L.map("store-map",{scrollWheelZoom:false}).setView([position.lat,position.lon],14); L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map); markers=L.layerGroup().addTo(map); }
    else { map.setView([position.lat,position.lon],14); markers.clearLayers(); }
    if(userMarker)userMarker.remove();
    userMarker=L.circleMarker([position.lat,position.lon],{radius:9,color:"#fff",weight:3,fillColor:"#16834b",fillOpacity:1}).addTo(map).bindPopup("La tua posizione");
    activePosition=position;
  };
  const renderStores = stores => {
    list.replaceChildren();
    if(!stores.length){const empty=document.createElement("p");empty.className="stores-empty";empty.textContent="Nessun supermercato trovato in questo raggio. Prova ad allargarlo.";list.append(empty);return;}
    stores.forEach(s=>s.distanceKm=distance(activePosition,s)); stores.sort((a,b)=>a.distanceKm-b.distanceKm);
    stores.forEach(store=>{
      const marker=L.marker([store.lat,store.lon]).addTo(markers);
      const popup=document.createElement("div"),title=document.createElement("strong"),detail=document.createElement("div");
      title.textContent=store.name; detail.textContent=(store.address||store.brand||"Punto vendita")+" · "+(store.distanceKm<1?Math.round(store.distanceKm*1000)+" m":store.distanceKm.toFixed(1).replace(".",",")+" km"); popup.append(title,detail); marker.bindPopup(popup);
      const card=document.createElement("article");card.className="store-result";
      const heading=document.createElement("div");heading.className="store-result-heading";
      const name=document.createElement("strong");name.textContent=store.name;
      const km=document.createElement("span");km.textContent=store.distanceKm<1?Math.round(store.distanceKm*1000)+" m":store.distanceKm.toFixed(1).replace(".",",")+" km";heading.append(name,km);
      const address=document.createElement("p");address.textContent=store.address||store.brand||"Indirizzo non disponibile";
      const hours=document.createElement("p");hours.className="store-hours";hours.textContent=store.opening_hours?"Orari registrati: "+store.opening_hours:"Orari non disponibili nei dati del negozio";
      const actions=document.createElement("div");actions.className="store-result-actions";
      const show=document.createElement("button");show.type="button";show.textContent="Vedi sulla mappa";show.addEventListener("click",()=>{map.setView([store.lat,store.lon],17);marker.openPopup();});
      const directions=document.createElement("a");directions.href="https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(store.lat+","+store.lon);directions.target="_blank";directions.rel="noopener noreferrer";directions.textContent="Indicazioni stradali ↗";
      const osm=document.createElement("a");osm.href=store.osm_url;osm.target="_blank";osm.rel="noopener noreferrer";osm.textContent="Dati negozio ↗";
      actions.append(show,directions,osm);card.append(heading,address,hours,actions);card.addEventListener("mouseenter",()=>marker.openPopup());card.addEventListener("focusin",()=>marker.openPopup());marker.on("click",()=>card.scrollIntoView({behavior:"smooth",block:"nearest"}));list.append(card);
    });
  };
  const loadStores=async position=>{
    initMap(position);say("Cerco i supermercati nei dintorni…");list.replaceChildren();
    try{const radius=Number(radiusInput.value)||5000,response=await fetch("/api/stores?lat="+encodeURIComponent(position.lat)+"&lon="+encodeURIComponent(position.lon)+"&radius="+radius),data=await response.json();if(!response.ok)throw new Error(data.message||"Non è stato possibile caricare i negozi.");renderStores(data.stores||[]);say((data.count||0)+" punti vendita trovati · dati OpenStreetMap aggiornati "+new Date(data.retrieved_at).toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"}),"success");setTimeout(()=>map.invalidateSize(),100);}
    catch(error){say(error.message||"Errore durante la ricerca.","error");}
  };
  const locate=()=>{
    if(!navigator.geolocation){say("Questo dispositivo non supporta la geolocalizzazione. Cerca una città qui sopra.","error");return;}
    say("Attendo il permesso per usare la tua posizione…");
    navigator.geolocation.getCurrentPosition(p=>loadStores({lat:p.coords.latitude,lon:p.coords.longitude}),e=>say(e.code===1?"Permesso negato. Puoi cercare manualmente una città o un indirizzo.":"Posizione non disponibile. Cerca manualmente una città o un indirizzo.","error"),{enableHighAccuracy:true,timeout:12000,maximumAge:300000});
  };
  const searchPlace=async()=>{
    const q=cityInput.value.trim();if(q.length<2){say("Scrivi una città o un indirizzo.","error");return;}say("Cerco la località…");
    try{const response=await fetch("/api/geocode?q="+encodeURIComponent(q)),data=await response.json();if(!response.ok)throw new Error(data.message||"Località non trovata.");await loadStores({lat:data.lat,lon:data.lon});}
    catch(error){say(error.message||"Ricerca non disponibile.","error");}
  };
  locateBtn.addEventListener("click",locate);searchBtn.addEventListener("click",searchPlace);cityInput.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();searchPlace();}});radiusInput.addEventListener("change",()=>{if(activePosition)loadStores(activePosition);});
  const year=document.getElementById("year");if(year)year.textContent=String(new Date().getFullYear());
  if(window.L){initMap({lat:42.5,lon:12.5});map.setZoom(5);say("Scegli una città oppure usa la tua posizione per trovare i negozi vicini.");}else say("La mappa non è riuscita a caricarsi. Ricarica la pagina.");
})();
