(() => {
  const mapRoot = document.getElementById("store-map");
  if (!mapRoot) return;
  const status = document.getElementById("stores-status");
  const list = document.getElementById("stores-list");
  const cityInput = document.getElementById("store-place");
  const searchBtn = document.getElementById("store-search");
  const locateBtn = document.getElementById("store-locate");
  const radiusInput = document.getElementById("store-radius");
  const retryBtn = document.getElementById("stores-retry");
  const mapNote = document.getElementById("stores-map-note");
  let map, markers, userMarker, activePosition, activePositionSource = "unknown", lastAction = null, lastStores = [], tileLayer;
  const say = (message, kind = "", retry = false) => {
    status.textContent = message;
    status.className = "stores-status" + (kind ? " " + kind : "");
    retryBtn.hidden = !retry;
  };
  const cleanText = (value, max = 180) => typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "";
  const validPoint = value => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value)) && Math.abs(Number(value)) <= 180;
  const normalizeStore = store => {
    if (!store || typeof store !== "object" || !validPoint(store.lat) || !validPoint(store.lon) || Math.abs(Number(store.lat)) > 90) return null;
    let osmUrl = "";
    try { const parsed = new URL(String(store.osm_url || "")); if (parsed.protocol === "https:" && parsed.hostname === "www.openstreetmap.org" && /^\/(node|way|relation)\/\d+$/.test(parsed.pathname)) osmUrl = parsed.href; } catch {}
    return { ...store, name: cleanText(store.name, 120) || "Supermercato", brand: cleanText(store.brand, 100), address: cleanText(store.address, 250), opening_hours: cleanText(store.opening_hours, 180), lat: Number(store.lat), lon: Number(store.lon), osm_url: osmUrl || "https://www.openstreetmap.org/" };
  };
  const distance = (a, b) => { const r=6371, rad=n=>n*Math.PI/180, dLat=rad(b.lat-a.lat), dLon=rad(b.lon-a.lon), x=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLon/2)**2; return 2*r*Math.asin(Math.sqrt(x)); };
  const showMapNote = message => { mapNote.hidden = !message; mapNote.textContent = message || ""; };
  const initMap = position => {
    if (!map) {
      map=L.map("store-map",{scrollWheelZoom:false}).setView([position.lat,position.lon],14);
      tileLayer=L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{
        maxZoom:19,
        attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>'
      });
      let tileErrors=0;
      tileLayer.on("tileerror",()=>{tileErrors++;showMapNote("Alcune immagini della mappa non si caricano. I negozi e le indicazioni restano disponibili nell’elenco. Premi Riprova ora per aggiornare la mappa.");say("La mappa cartografica ha un problema temporaneo; puoi comunque usare l’elenco dei negozi.","warning",true);lastAction=()=>{tileLayer.redraw();if(activePosition)loadStores(activePosition);};});
      tileLayer.on("tileload",()=>{if(tileErrors){tileErrors=0;showMapNote("");}});
      tileLayer.addTo(map);
      markers=L.layerGroup().addTo(map);
    } else {
      map.setView([position.lat,position.lon],14);
      markers.clearLayers();
    }
    if(userMarker)userMarker.remove();
    userMarker=L.circleMarker([position.lat,position.lon],{radius:9,color:"#fff",weight:3,fillColor:"#16834b",fillOpacity:1}).addTo(map).bindPopup("Posizione di ricerca");
    activePosition=position;
  };
  const renderStores = stores => {
    list.replaceChildren();
    lastStores=stores.slice();
    if(!stores.length){
      const empty=document.createElement("p");empty.className="stores-empty";empty.textContent="Nessun supermercato trovato in questo raggio. Prova ad allargarlo.";list.append(empty);return;
    }
    stores.forEach(s=>s.distanceKm=distance(activePosition,s)); stores.sort((a,b)=>a.distanceKm-b.distanceKm);
    try {
      localStorage.setItem("spesafacile-store-map-v1", JSON.stringify({
        city: activePositionSource === "city" ? cleanText(cityInput.value, 100) : "",
        position: { lat: activePosition.lat, lon: activePosition.lon },
        positionSource: activePositionSource,
        savedAt: Date.now(),
        stores: stores.slice(0, 250).map(({ id, name, brand, address, lat, lon, osm_url }) => ({ id, name, brand, address, lat, lon, osm_url }))
      }));
    } catch {}
    stores.forEach(store=>{
      const marker=L.marker([store.lat,store.lon]).addTo(markers);
      const popup=document.createElement("div"),title=document.createElement("strong"),detail=document.createElement("div"),route=document.createElement("a");
      title.textContent=store.name;
      detail.textContent=(store.brand ? store.brand+" · " : "")+(store.address||"Indirizzo non disponibile");
      route.href="https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(store.lat+","+store.lon);
      route.target="_blank";route.rel="noopener noreferrer";route.textContent="Indicazioni stradali";
      popup.append(title,detail,route);marker.bindPopup(popup);
      const card=document.createElement("article");card.className="store-result";
      const heading=document.createElement("div");heading.className="store-result-heading";
      const name=document.createElement("strong");name.textContent=store.name;
      const km=document.createElement("span");km.textContent=store.distanceKm<1?Math.round(store.distanceKm*1000)+" m":store.distanceKm.toFixed(1).replace(".",",")+" km";heading.append(name,km);
      const address=document.createElement("p");address.textContent=[store.brand,store.address].filter(Boolean).join(" · ")||"Indirizzo non disponibile";
      const hours=document.createElement("p");hours.className="store-hours";hours.textContent=store.opening_hours?"Orari registrati: "+store.opening_hours:"Orari non disponibili nei dati del negozio";
      const actions=document.createElement("div");actions.className="store-result-actions";
      const show=document.createElement("button");show.type="button";show.textContent="Vedi sulla mappa";show.addEventListener("click",()=>{map.setView([store.lat,store.lon],17);marker.openPopup();});
      const directions=document.createElement("a");directions.href=route.href;directions.target="_blank";directions.rel="noopener noreferrer";directions.textContent="Indicazioni stradali ↗";
      const osm=document.createElement("a");osm.href=store.osm_url;osm.target="_blank";osm.rel="noopener noreferrer";osm.textContent="Dati OpenStreetMap ↗";
      actions.append(show,directions,osm);card.append(heading,address,hours,actions);
      card.addEventListener("mouseenter",()=>marker.openPopup());card.addEventListener("focusin",()=>marker.openPopup());
      marker.on("click",()=>card.scrollIntoView({behavior:"smooth",block:"nearest"}));list.append(card);
    });
  };
  const loadStores=async (position, {keepPrevious=true,source="city"}={})=>{
    const previousPosition=activePosition;
    const previousStores=lastStores.slice();
    lastAction=()=>loadStores(position);
    if(!keepPrevious || !lastStores.length) list.replaceChildren();
    activePositionSource=source;initMap(position);say("Cerco i supermercati nei dintorni…");showMapNote("");
    try{
      const selectedRadius=Number(radiusInput.value)||5000;
      const radius=[2000,5000,10000,15000].includes(selectedRadius)?selectedRadius:5000;
      const response=await fetch("/api/stores?lat="+encodeURIComponent(position.lat)+"&lon="+encodeURIComponent(position.lon)+"&radius="+radius,{cache:"no-store",signal:AbortSignal.timeout(15000)});
      if(!response.headers.get("content-type")?.includes("application/json"))throw new Error("response");
      const data=await response.json();
      if(!response.ok||!data||typeof data!=="object")throw new Error("stores");
      renderStores(data.stores);
      const time=data.retrieved_at?new Date(data.retrieved_at).toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"}):"";
      if(data.fallback){
        say("Mostro "+(data.count||0)+" punti vendita salvati in precedenza. Dati non aggiornati: "+(data.fallback_message||"fonte temporaneamente non disponibile"),"warning",true);
      }else{
        say((data.count||0)+" punti vendita trovati · OpenStreetMap"+(time?" · aggiornati alle "+time:""),"success");
      }
      setTimeout(()=>map.invalidateSize(),120);
    }catch{
      const hasPrevious=previousStores.length>0 && previousPosition;
      if(hasPrevious){activePositionSource=activePositionSource;initMap(previousPosition);renderStores(previousStores);setTimeout(()=>map.invalidateSize(),120);}
      say("Ricerca temporaneamente non disponibile."+(hasPrevious?" Ho mantenuto sulla mappa e nell’elenco i risultati dell’ultima ricerca riuscita.":" Puoi riprovare o cambiare località."),"error",true);
      if(!hasPrevious){
        const note=document.createElement("p");note.className="stores-empty";note.textContent="Non è stato possibile recuperare nuovi punti vendita. Riprova tra poco oppure cerca un’altra città.";list.replaceChildren(note);
      }
    }
  };
  const locate=()=>{
    lastAction=locate;
    if(!navigator.geolocation){say("Questo dispositivo non supporta la posizione. Cerca una città o un indirizzo.","error",true);return;}
    say("Attendo il permesso per usare la tua posizione…");
    navigator.geolocation.getCurrentPosition(p=>{cityInput.value="";loadStores({lat:p.coords.latitude,lon:p.coords.longitude},{source:"device"});},e=>{
      const message=e.code===1?"Permesso negato: non abbiamo accesso alla tua posizione. Puoi cercare manualmente una città o un indirizzo.":"Posizione non disponibile o richiesta scaduta. Cerca manualmente una città o un indirizzo.";
      say(message,"error",true);
    },{enableHighAccuracy:true,timeout:12000,maximumAge:300000});
  };
  const searchPlace=async()=>{
    const raw=cityInput.value.trim(),q=cleanText(raw,100);lastAction=searchPlace;
    if(q.length<2||/[<>]/.test(raw)){say("Scrivi una città o un indirizzo valido (massimo 100 caratteri).","error",true);cityInput.focus();return;}
    say("Cerco la località…");
    try{
      const response=await fetch("/api/geocode?q="+encodeURIComponent(q),{signal:AbortSignal.timeout(10000)});
      if(!response.headers.get("content-type")?.includes("application/json"))throw new Error("response");
      const data=await response.json();
      if(!response.ok||!Number.isFinite(Number(data.lat))||!Number.isFinite(Number(data.lon))||Math.abs(Number(data.lat))>90||Math.abs(Number(data.lon))>180)throw new Error("geocode");
      cityInput.value=q;await loadStores({lat:Number(data.lat),lon:Number(data.lon)},{source:"city"});
    }catch{say("Ricerca della località non disponibile. Controlla il testo e riprova.","error",true);}
  };
  retryBtn.addEventListener("click",()=>{if(lastAction)lastAction();else if(activePosition)loadStores(activePosition);else say("Cerca prima una città oppure usa la tua posizione.","error");});
  locateBtn.addEventListener("click",locate);searchBtn.addEventListener("click",searchPlace);
  cityInput.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();searchPlace();}});
  radiusInput.addEventListener("change",()=>{if(activePosition)loadStores(activePosition);});
  const year=document.getElementById("year");if(year)year.textContent=String(new Date().getFullYear());
  if(window.L){initMap({lat:42.5,lon:12.5});map.setZoom(5);say("Scegli una città oppure usa la tua posizione per trovare i negozi vicini.");const requestedCity=new URLSearchParams(location.search).get("city");if(requestedCity){cityInput.value=cleanText(requestedCity,100);searchPlace();}}
  else {say("La libreria della mappa non è disponibile. L’elenco dei negozi potrà essere caricato dopo una nuova ricerca.","error",true);}
})();