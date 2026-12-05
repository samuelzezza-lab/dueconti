(() => {
  const mapRoot = document.getElementById("store-map");
  if (!mapRoot) return;
  const status = document.getElementById("stores-status");
  const list = document.getElementById("stores-list");
  const cityInput = document.getElementById("store-place");
  const searchForm = document.getElementById("stores-search-form");
  const suggestions = document.getElementById("store-place-suggestions");
  const confirmBtn = document.getElementById("stores-confirm");
  const brandInput = document.getElementById("store-brand");
  let selectedPlace = null, suggestionTimer = null, suggestionSequence = 0;
  const locateBtn = document.getElementById("store-locate");
  const radiusInput = document.getElementById("store-radius");
  const retryBtn = document.getElementById("stores-retry");
  const mapNote = document.getElementById("stores-map-note");
  let map, markers, userMarker, activePosition, activePositionSource = "unknown", lastAction = null, lastStores = [], tileLayer, lastStoresCity = "";
  const localStoresKey = "spesafacile-store-cache-v1";
  const say = (message, kind = "", retry = false) => {
    status.textContent = message;
    status.className = "stores-status" + (kind ? " " + kind : "");
    retryBtn.hidden = !retry;
  };
  const cleanText = (value, max = 180) => typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, max) : "";
  const validPoint = value => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value)) && Math.abs(Number(value)) <= 180;
  const normalizeStore = store => {
    if (!store || typeof store !== "object" || !validPoint(store.lat) || !validPoint(store.lon) || Math.abs(Number(store.lat)) > 90) return null;
    let googleMapsUri = "";
    try { const parsed = new URL(String(store.googleMapsUri || "")); if (parsed.protocol === "https:" && (parsed.hostname === "www.google.com" || parsed.hostname === "maps.google.com" || parsed.hostname === "google.com")) googleMapsUri = parsed.href; } catch {}
    return { ...store, name: cleanText(store.name, 120) || "Supermercato", brand: cleanText(store.brand, 100), address: cleanText(store.address, 250), opening_hours: cleanText(store.opening_hours, 180), lat: Number(store.lat), lon: Number(store.lon), googleMapsUri };
  };
  const distance = (a, b) => { const r=6371, rad=n=>n*Math.PI/180, dLat=rad(b.lat-a.lat), dLon=rad(b.lon-a.lon), x=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLon/2)**2; return 2*r*Math.asin(Math.sqrt(x)); };
  const normalizeLocality = value => String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("it").replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
  const brandCacheKey = "prezzospesa-brand-store-cache-v4";
  const brandCacheTtl = 45 * 60 * 1000;
  const brandMemoryCache = new Map();
  let lastBrandSearchState = null, brandSearchSequence = 0;
  const readBrandCache = key => {
    const memory = brandMemoryCache.get(key);
    if (memory && Date.now() - memory.savedAt < brandCacheTtl) return memory;
    try {
      const rows = JSON.parse(localStorage.getItem(brandCacheKey) || "{}");
      const entry = rows && rows[key];
      if (entry && Array.isArray(entry.stores) && Date.now() - Number(entry.savedAt) < brandCacheTtl) {
        brandMemoryCache.set(key, entry);
        return entry;
      }
    } catch {}
    return null;
  };
  const saveBrandCache = (key, entry) => {
    brandMemoryCache.set(key, entry);
    try {
      const rows = JSON.parse(localStorage.getItem(brandCacheKey) || "{}");
      const safeRows = rows && typeof rows === "object" ? rows : {};
      for (const [savedKey, saved] of Object.entries(safeRows)) if (!saved || Date.now() - Number(saved.savedAt) >= brandCacheTtl) delete safeRows[savedKey];
      safeRows[key] = entry;
      const keys = Object.keys(safeRows);
      for (const oldKey of keys.slice(0, Math.max(0, keys.length - 12))) delete safeRows[oldKey];
      localStorage.setItem(brandCacheKey, JSON.stringify(safeRows));
    } catch {}
  };
  const filterBrandStores = (rawStores, center, radius, brand) => {
    const brandKey = normalizeLocality(brand);
    const identities = new Set();
    const normalized = rawStores.map(normalizeStore).filter(Boolean);
    const googleLocations = new Set(normalized.filter(store => store.source === "Google Places")
      .map(store => [store.lat.toFixed(5), store.lon.toFixed(5), normalizeLocality(store.address)].join("|")));
    return normalized.filter(store => {
      const nameKey = normalizeLocality(store.name), storeBrand = normalizeLocality(store.brand);
      const matchesBrand = nameKey.includes(brandKey) || storeBrand.includes(brandKey);
      if (!matchesBrand || distance(center, store) > radius / 1000) return false;
      const locationKey = [store.lat.toFixed(5), store.lon.toFixed(5), normalizeLocality(store.address)].join("|");
      if (store.source === "OpenStreetMap" && googleLocations.has(locationKey)) return false;
      const identity = store.source === "Google Places" && store.id ? "place:" + store.id : locationKey;
      if (identities.has(identity)) return false;
      identities.add(identity);
      return true;
    }).map(store => ({ ...store, distanceKm: distance(center, store) }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  };
  const showStoreSkeleton = () => {
    list.replaceChildren();
    for (let i = 0; i < 3; i++) {
      const row = document.createElement("div");
      row.className = "store-skeleton";
      const line = document.createElement("span");
      const subline = document.createElement("i");
      const secondLine = document.createElement("i");
      row.append(line, subline, secondLine);
      list.append(row);
    }
  };
  const readLocalStoreSnapshot = (position, city, radius) => {
    try {
      const snapshots = JSON.parse(localStorage.getItem(localStoresKey) || "[]");
      if (!Array.isArray(snapshots)) return null;
      const cityKey = normalizeLocality(city);
      const now = Date.now();
      const matches = snapshots.filter(entry => entry && Array.isArray(entry.stores) && entry.stores.length &&
        Number.isFinite(Number(entry.savedAt)) && now - Number(entry.savedAt) < 24 * 60 * 60 * 1000 &&
        Number(entry.radius) > 0 &&
        (cityKey ? entry.cityKey === cityKey && entry.position && distance(position, entry.position) <= Math.max(1, Math.min(15, Number(radius) / 1000)) : entry.positionSource === "device" && entry.position &&
          distance(position, entry.position) <= 1));
      matches.sort((a,b) => Number(b.savedAt) - Number(a.savedAt));
      const entry = matches[0];
      if (!entry) return null;
      const stores = entry.stores.map(normalizeStore).filter(Boolean);
      return stores.length ? { ...entry, stores } : null;
    } catch { return null; }
  };
  const saveLocalStoreSnapshot = (stores, position, radius) => {
    const city = activePositionSource === "city" ? cleanText(cityInput.value, 100) : "";
    const cityKey = normalizeLocality(city);
    const snapshot = {
      city, cityKey, position: { lat: position.lat, lon: position.lon },
      positionSource: activePositionSource, radius, savedAt: Date.now(),
      stores: stores.slice(0, 250).map(({ id, name, brand, address, lat, lon, osm_url, type, opening_hours }) =>
        ({ id, name, brand, address, lat, lon, osm_url, type, opening_hours }))
    };
    try {
      const current = JSON.parse(localStorage.getItem(localStoresKey) || "[]");
      const rows = Array.isArray(current) ? current.filter(x => !(x && x.cityKey === cityKey &&
        (cityKey || x.positionSource === activePositionSource))) : [];
      rows.push(snapshot);
      localStorage.setItem(localStoresKey, JSON.stringify(rows.slice(-12)));
      localStorage.setItem("spesafacile-store-map-v1", JSON.stringify({
        city, position: snapshot.position, positionSource: activePositionSource,
        savedAt: snapshot.savedAt, stores: snapshot.stores
      }));
    } catch {}
  };
  const showMapNote = message => { mapNote.hidden = !message; mapNote.textContent = message || ""; };
  const initMap = position => {
    if (!map) {
      map=L.map("store-map",{scrollWheelZoom:false}).setView([position.lat,position.lon],14);
      tileLayer=L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{
        maxZoom:19,
        attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>'
      });
      let tileErrors=0;
      tileLayer.on("tileerror",()=>{tileErrors++;showMapNote("Alcune immagini della mappa non si caricano. I negozi e le indicazioni restano disponibili nell’elenco. Premi Riprova ora per aggiornare la mappa.");say("La mappa cartografica ha un problema temporaneo; puoi comunque usare l’elenco dei negozi.","warning",true);lastAction=()=>{tileLayer.redraw();if(activePosition)loadStores(activePosition,{source:activePositionSource});};});
      tileLayer.on("tileload",()=>{if(tileErrors){tileErrors=0;showMapNote("");}});
      tileLayer.addTo(map);
      markers=typeof L.markerClusterGroup==="function"?L.markerClusterGroup({showCoverageOnHover:false,spiderfyOnMaxZoom:true,chunkedLoading:true,maxClusterRadius:40,disableClusteringAtZoom:12}):L.layerGroup();markers.addTo(map);
    } else {
      map.setView([position.lat,position.lon],14);
      markers.clearLayers();
    }
    if(userMarker)userMarker.remove();
    userMarker=L.circleMarker([position.lat,position.lon],{radius:9,color:"#fff",weight:3,fillColor:"#16834b",fillOpacity:1}).addTo(map).bindPopup("Posizione di ricerca");
    activePosition=position;
  };
  const renderStores = (stores, { persist = true, radius = Number(radiusInput.value) || 5000 } = {}) => {
    list.replaceChildren();
    lastStores=stores.slice();
    if(!stores.length){
      const empty=document.createElement("p");empty.className="stores-empty";empty.textContent="Nessun supermercato trovato in questo raggio. Prova ad allargarlo.";list.append(empty);return;
    }
    stores.forEach(s=>s.distanceKm=distance(activePosition,s)); stores.sort((a,b)=>a.distanceKm-b.distanceKm);
    if (persist && activePosition) saveLocalStoreSnapshot(stores, activePosition, radius);
    stores.forEach(store=>{
      const marker=L.marker([store.lat,store.lon]).addTo(markers);
      const popup=document.createElement("div"),title=document.createElement("strong"),detail=document.createElement("div"),route=document.createElement("a");
      title.textContent=store.name;
      detail.textContent=(store.brand ? store.brand+" · " : "")+(store.address||"Indirizzo non disponibile")+" · "+(store.distanceKm<1?Math.round(store.distanceKm*1000)+" m":store.distanceKm.toFixed(1).replace(".",",")+" km");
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
      const maps=document.createElement("a");maps.href=store.googleMapsUri||("https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(store.name+" "+store.address));maps.target="_blank";maps.rel="noopener noreferrer";maps.textContent="Apri su Google Maps ↗";
      actions.append(show,directions,maps);card.append(heading,address,hours,actions);
      card.addEventListener("mouseenter",()=>marker.openPopup());card.addEventListener("focusin",()=>marker.openPopup());
      marker.on("click",()=>card.scrollIntoView({behavior:"smooth",block:"nearest"}));list.append(card);
    });
  };
  const loadStores=async (position, {keepPrevious=true,source="city"}={})=>{
    const previousPosition=activePosition;
    const previousStores=lastStores.slice();
    lastAction=()=>loadStores(position,{source});
    activePositionSource=source;
    const selectedRadius=Number(radiusInput.value)||50000;
    const radius=[2000,5000,10000,20000,50000].includes(selectedRadius)?selectedRadius:50000;
    const city=source==="city"?cleanText(cityInput.value,100):"";
    const localSnapshot=readLocalStoreSnapshot(position,city,radius);
    initMap(position);
    if(localSnapshot){
      renderStores(localSnapshot.stores,{persist:false,radius});
      lastStoresCity=localSnapshot.cityKey||"";
      const savedAt=localSnapshot.savedAt?new Date(localSnapshot.savedAt).toLocaleString("it-IT"):"data non disponibile";
      say("Elenco salvato · "+localSnapshot.stores.length+" punti vendita · aggiornato il "+savedAt+". Provo a recuperare dati più recenti.","warning",true);
    }else if(previousStores.length && previousPosition && keepPrevious){
      initMap(previousPosition);renderStores(previousStores,{persist:false,radius});
      initMap(position);
      say("Mantengo visibili i risultati precedenti mentre cerco i negozi per la nuova località…","warning",true);
    }else{
      say("Cerco i supermercati nei dintorni…");
    }
    showMapNote("");
    try{
      const response=await fetch("/api/stores?lat="+encodeURIComponent(position.lat)+"&lon="+encodeURIComponent(position.lon)+"&radius="+radius+"&city="+encodeURIComponent(city),{cache:"no-store",signal:AbortSignal.timeout(40000)});
      if(!response.headers.get("content-type")?.includes("application/json"))throw new Error("response");
      const data=await response.json();
      if(!response.ok||!data||typeof data!=="object"||!Array.isArray(data.stores))throw new Error("stores");
      if(data.fallback){
        if(data.stores.length){renderStores(data.stores,{persist:false,radius});lastStoresCity=normalizeLocality(city);}
        const cachedAt=data.cached_at?new Date(data.cached_at).toLocaleString("it-IT"):"data non disponibile";
        say("Elenco salvato · "+(data.count||0)+" punti vendita · fonte: "+cleanText(data.source||"mappa",40)+" · ultimo aggiornamento: "+cachedAt+". Tocca Riprova per aggiornare.","warning",true);
      }else if(data.stores.length){
        renderStores(data.stores,{persist:true,radius});
        lastStoresCity=normalizeLocality(city);
        const time=data.retrieved_at?new Date(data.retrieved_at).toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"}):"";
        say((data.count||0)+" punti vendita trovati · "+cleanText(data.source||"Ricerca disponibile",40)+(time?" · aggiornati alle "+time:""),"success");
      }else if(localSnapshot || previousStores.length){
        if(!localSnapshot && previousStores.length && previousPosition){initMap(previousPosition);renderStores(previousStores,{persist:false,radius});}
        say("Nessun nuovo punto vendita restituito. Mantengo visibile l’ultimo elenco riuscito; puoi allargare il raggio o riprovare.","warning",true);
      }else{
        renderStores([],{persist:false,radius});
        say("Nessun punto vendita trovato nel raggio selezionato. Prova ad allargarlo o riprova.","warning",true);
      }
      setTimeout(()=>map.invalidateSize(),120);
    }catch{
      const previousMatches=previousPosition && (distance(position,previousPosition)<=1 || (city && lastStoresCity===normalizeLocality(city)));
      const fallbackStores=localSnapshot?.stores?.length?localSnapshot.stores:(previousMatches?previousStores:[]);
      const fallbackPosition=localSnapshot?position:(previousPosition||position);
      if(fallbackStores.length){
        initMap(fallbackPosition);
        renderStores(fallbackStores,{persist:false,radius});
        const sourceLabel=localSnapshot?"Elenco locale salvato":"Ultimo elenco della sessione"+(lastStoresCity?" per la ricerca precedente":"");
        say(sourceLabel+" · "+fallbackStores.length+" punti vendita. Il servizio esterno non risponde: tocca Riprova per aggiornare.","warning",true);
        showMapNote("Stai visualizzando dati salvati, non un aggiornamento in tempo reale. Controlla indirizzi e disponibilità prima di partire.");
      }else{
        say("Nessun punto vendita disponibile in questo momento. Puoi allargare il raggio o riprovare.","warning",true);
        const note=document.createElement("p");note.className="stores-empty";note.textContent="Non è stato possibile recuperare punti vendita per questa zona. Riprova tra poco o prova un raggio più ampio.";list.replaceChildren(note);
      }
      setTimeout(()=>map.invalidateSize(),120);
    }
  };
  const locate=()=>{
    lastAction=locate;
    if(!navigator.geolocation){say("Questo dispositivo non supporta la posizione. Cerca una città o un indirizzo.","error",true);return;}
    say("Attendo il permesso per usare la tua posizione…");
    navigator.geolocation.getCurrentPosition(p=>{
      activePosition={lat:p.coords.latitude,lon:p.coords.longitude};activePositionSource="device";selectedPlace=null;cityInput.value="";
      suggestions.hidden=true;cityInput.setAttribute("aria-expanded","false");
      say("Posizione acquisita. Inserisci l'insegna e premi «Conferma scelta».","success");
    },e=>{
      const message=e.code===1?"Permesso negato: non abbiamo accesso alla tua posizione. Puoi cercare manualmente una città o un indirizzo.":"Posizione non disponibile o richiesta scaduta. Cerca manualmente una città o un indirizzo.";
      say(message,"error",true);
    },{enableHighAccuracy:true,timeout:12000,maximumAge:300000});
  };
  const renderPlaceSuggestions=items=>{
    suggestions.replaceChildren();
    items.forEach(item=>{
      const button=document.createElement("button");button.type="button";button.className="store-place-suggestion";button.setAttribute("role","option");
      button.textContent=item.label;button.addEventListener("click",()=>{
        selectedPlace={lat:Number(item.lat),lon:Number(item.lon),label:item.label};cityInput.value=item.label;
        suggestions.hidden=true;cityInput.setAttribute("aria-expanded","false");cityInput.focus();
      });suggestions.append(button);
    });
    suggestions.hidden=!items.length;cityInput.setAttribute("aria-expanded",items.length?"true":"false");
  };
  const fetchPlaceSuggestions=async query=>{
    const sequence=++suggestionSequence;
    try{
      const response=await fetch("/api/geocode-suggest?q="+encodeURIComponent(query),{signal:AbortSignal.timeout(7000)});
      if(!response.ok||!response.headers.get("content-type")?.includes("application/json"))return;
      const data=await response.json();if(sequence!==suggestionSequence)return;
      renderPlaceSuggestions(Array.isArray(data.suggestions)?data.suggestions:[]);
    }catch{if(sequence===suggestionSequence)renderPlaceSuggestions([]);}
  };
  const resolvePlace=async()=>{
    const query=cleanText(cityInput.value,100);
    if(query.length<2||/[<>]/.test(cityInput.value)){say("Scrivi una città o un indirizzo valido.","error",true);cityInput.focus();return null;}
    if(selectedPlace&&normalizeLocality(selectedPlace.label)===normalizeLocality(query))return selectedPlace;
    const response=await fetch("/api/geocode?q="+encodeURIComponent(query),{signal:AbortSignal.timeout(10000)});
    if(!response.ok||!response.headers.get("content-type")?.includes("application/json"))throw new Error("geocode");
    const data=await response.json();
    if(!Number.isFinite(Number(data.lat))||!Number.isFinite(Number(data.lon)))throw new Error("geocode");
    selectedPlace={lat:Number(data.lat),lon:Number(data.lon),label:data.label||query};return selectedPlace;
  };

  const searchBrand=async()=>{
    const sequence=++brandSearchSequence;
    const brand=cleanText(brandInput?.value||"",80),city=cleanText(cityInput.value,100);
    lastAction=searchBrand;
    if(brand.length<2){say("Inserisci il nome dell'insegna da cercare.","error",true);brandInput?.focus();return;}
    if(city.length<2&&!activePosition){say("Inserisci una città oppure usa prima la tua posizione.","error",true);cityInput.focus();return;}
    const coordinateSearch=city.length<2&&!!activePosition;
    const searchArea=city||((activePosition.lat.toFixed(5))+","+(activePosition.lon.toFixed(5)));
    const brandKey=normalizeLocality(brand),cityKey=normalizeLocality(searchArea);
    const cacheKey=brandKey+"|"+cityKey+"|"+(Number(radiusInput.value)||50000);
    const fallbackUrl="https://www.google.com/maps/search/?api=1&query="+encodeURIComponent((brand+" "+searchArea).trim());
    const cached=readBrandCache(cacheKey);
    let center=cached?.center;
    if(!center && coordinateSearch) center={lat:activePosition.lat,lon:activePosition.lon};
    if(!center && activePosition && activePositionSource==="city") center={lat:activePosition.lat,lon:activePosition.lon};
    const applyResults=(rawStores,centerPosition,{fromCache=false,retrievedAt=""}={})=>{
      const matches=filterBrandStores(rawStores,centerPosition,Number(radiusInput.value)||5000,brand);
      activePositionSource="city";
      activePosition=centerPosition;
      initMap(centerPosition);
      lastBrandSearchState={brand,city,cityKey,center:centerPosition,stores:rawStores.slice(),retrievedAt};
      lastStoresCity=cityKey;
      renderStores(matches,{persist:false,radius:Number(radiusInput.value)||5000});
      if(matches.length) {
        const bounds=L.latLngBounds([[centerPosition.lat,centerPosition.lon],...matches.map(store=>[store.lat,store.lon])]);
        map.fitBounds(bounds,{padding:[28,28],maxZoom:14});
      } else map.setView([centerPosition.lat,centerPosition.lon],13);
      const range=Number(radiusInput.value)||50000;
      say(matches.length
        ? matches.length+" punti vendita "+brand+" "+(range>=50000?"in città e dintorni":"entro "+String(range/1000).replace(".",",")+" km")+" · "+(fromCache?"cache locale":"fonti disponibili")+(retrievedAt?" · aggiornati alle "+new Date(retrievedAt).toLocaleTimeString("it-IT",{hour:"2-digit",minute:"2-digit"}):"")
        : "Nessun punto vendita "+brand+" "+(range>=50000?"nell’area selezionata":"entro "+String(range/1000).replace(".",",")+" km")+". Prova a verificare la località.",
        matches.length?"success":"warning",true);
      setTimeout(()=>map.invalidateSize(),120);
    };
    if(cached?.center && Array.isArray(cached.stores)){
      applyResults(cached.stores,cached.center,{fromCache:true,retrievedAt:cached.retrievedAt});
      return;
    }
    const hadResults=lastStores.length>0;
    if(!hadResults) showStoreSkeleton();
    say("Cerco "+brand+" in "+searchArea+"…");
    showMapNote("");
    try{
      if(!center){
        const geoResponse=await fetch("/api/geocode?q="+encodeURIComponent(searchArea),{cache:"no-store",signal:AbortSignal.timeout(10000)});
        if(!geoResponse.headers.get("content-type")?.includes("application/json"))throw new Error("geocode-response");
        const geo=await geoResponse.json();
        if(sequence!==brandSearchSequence)return;
        if(!geoResponse.ok||!Number.isFinite(Number(geo.lat))||!Number.isFinite(Number(geo.lon)))throw new Error("geocode");
        center={lat:Number(geo.lat),lon:Number(geo.lon)};
      }
      const placesCenter=center||activePosition;
      if(!placesCenter)throw new Error("center");
      const placesArea=placesCenter.lat.toFixed(5)+","+placesCenter.lon.toFixed(5);
      const selectedRadius=Number(radiusInput.value)||50000;
      const response=await fetch("/api/stores-by-brand?brand="+encodeURIComponent(brand)+"&city="+encodeURIComponent(city||searchArea)+"&lat="+encodeURIComponent(placesCenter.lat)+"&lon="+encodeURIComponent(placesCenter.lon)+"&radius="+encodeURIComponent(selectedRadius),{cache:"no-store",signal:AbortSignal.timeout(55000)});
      if(!response.headers.get("content-type")?.includes("application/json"))throw new Error("response");
      const data=await response.json();
      if(sequence!==brandSearchSequence)return;
      if(!response.ok)throw new Error("HTTP_"+response.status);
      if(data?.fallback && !Array.isArray(data.stores))throw new Error(data.google_status||"PLACES_ERROR");
      const rawStores=(Array.isArray(data.stores)?data.stores:[]).map(normalizeStore).filter(Boolean);
      if(!rawStores.length) {
        const googleStatus=cleanText(data.google_status||"ZERO_RESULTS",60).toUpperCase();
        const messages={
          REQUEST_DENIED:"Google ha rifiutato la chiave API. Controlla che Places API (New) sia abilitata e che la chiave consenta richieste server-to-server dal Worker.",
          OVER_QUERY_LIMIT:"Google ha limitato temporaneamente le richieste. Riprova tra qualche minuto e controlla quote e fatturazione.",
          ZERO_RESULTS:"Google e OpenStreetMap non hanno restituito punti vendita per questa insegna nell’area selezionata.",
          API_KEY_MISSING:"La chiave Google Places non è configurata nel Worker.",
          NETWORK_ERROR:"Google Places non è raggiungibile in questo momento."
        };
        const message=messages[googleStatus]||("Ricerca punti vendita non riuscita ("+googleStatus+(data.google_http_status?" · HTTP "+data.google_http_status:"")+").");
        say(message,"warning",true);
        list.replaceChildren();
        const note=document.createElement("p");note.className="stores-empty";note.textContent=message;list.append(note);
        showMapNote("Puoi riprovare oppure aprire la ricerca direttamente su Google Maps.");
        return;
      }
      const entry={savedAt:Date.now(),center,stores:rawStores,retrievedAt:data.retrieved_at||""};
      saveBrandCache(cacheKey,entry);
      applyResults(rawStores,center,{retrievedAt:data.retrieved_at||""});
      if(data.google_status==="PARTIAL_RESULTS") {
        say(rawStores.length+" punti vendita trovati · Google Places ha restituito risultati parziali"+(data.google_http_status?" (HTTP "+data.google_http_status+")":"")+". Alcuni risultati potrebbero mancare.","warning",true);
        if(data.google_error_message)showMapNote("Dettaglio Google Places: "+cleanText(data.google_error_message,180));
      } else if(data.google_status && !["OK","ZERO_RESULTS"].includes(data.google_status) && data.source==="OpenStreetMap") {
        say(rawStores.length+" punti vendita trovati tramite OpenStreetMap · Google Places: "+data.google_status+(data.google_http_status?" (HTTP "+data.google_http_status+")":""),"warning",true);
      }
    }catch(error){
      if(sequence!==brandSearchSequence)return;
      const latest=readBrandCache(cacheKey);
      if(latest?.center && Array.isArray(latest.stores)) applyResults(latest.stores,latest.center,{fromCache:true,retrievedAt:latest.retrievedAt});
      else {
        if(!hadResults) list.replaceChildren();
        const code=String(error?.message||"").toUpperCase();
        const message=code==="HTTP_403"||code==="REQUEST_DENIED"
          ? "Accesso a Google Places negato (HTTP 403). Verifica chiave API, abilitazione Places API (New) e restrizioni della chiave."
          : code==="HTTP_429"||code==="OVER_QUERY_LIMIT"
            ? "Limite Google Places raggiunto (HTTP 429). Riprova tra qualche minuto e controlla quote e fatturazione."
            : code.startsWith("HTTP_5")
              ? "Google Places non è disponibile in questo momento ("+code.replace("_"," ")+"). Riprova tra poco."
              : "Ricerca non disponibile al momento. Controlla la città o riprova tra poco.";
        say(message,"error",true);
        showMapNote("Puoi riprovare senza perdere i criteri di ricerca.");
      }
    }
  };

  retryBtn.addEventListener("click",()=>{if(lastAction)lastAction();else if(activePosition)loadStores(activePosition);else say("Scegli una città oppure usa la tua posizione.","error");});
  locateBtn.addEventListener("click",locate);
  searchForm.addEventListener("submit",async event=>{
    event.preventDefault();suggestions.hidden=true;cityInput.setAttribute("aria-expanded","false");
    const brand=cleanText(brandInput.value,80);
    if(brand.length<2){say("Inserisci il nome del supermercato o dell'insegna.","error",true);brandInput.focus();return;}
    if(cleanText(cityInput.value,100).length>=2){
      say("Confermo la località…");
      try{const place=await resolvePlace();if(!place)return;activePosition={lat:place.lat,lon:place.lon};activePositionSource="city";await searchBrand();}
      catch{say("Località non trovata. Scegli un suggerimento o controlla l'indirizzo.","error",true);}
    }else if(activePosition&&activePositionSource==="device"){await searchBrand();}
    else{say("Scegli una città o un indirizzo, oppure usa la tua posizione.","error",true);cityInput.focus();}
  });
  cityInput.addEventListener("input",()=>{
    selectedPlace=null;clearTimeout(suggestionTimer);const query=cleanText(cityInput.value,100);
    if(query.length<3){renderPlaceSuggestions([]);return;}
    suggestionTimer=setTimeout(()=>fetchPlaceSuggestions(query),350);
  });
  cityInput.addEventListener("focus",()=>{if(suggestions.childElementCount)suggestions.hidden=false;});
  document.addEventListener("click",event=>{if(!event.target.closest(".stores-place-field")){suggestions.hidden=true;cityInput.setAttribute("aria-expanded","false");}});
  cityInput.addEventListener("keydown",event=>{if(event.key==="Escape"){suggestions.hidden=true;cityInput.setAttribute("aria-expanded","false");}});
  brandInput.addEventListener("keydown",event=>{if(event.key==="Enter"){event.preventDefault();searchForm.requestSubmit();}});
  radiusInput.addEventListener("change",()=>{
    if(lastBrandSearchState){
      const state=lastBrandSearchState;
      const matches=filterBrandStores(state.stores,state.center,Number(radiusInput.value)||5000,state.brand);
      activePosition=state.center;activePositionSource="city";initMap(state.center);renderStores(matches,{persist:false,radius:Number(radiusInput.value)||5000});
      if(matches.length)map.fitBounds(L.latLngBounds([[state.center.lat,state.center.lon],...matches.map(store=>[store.lat,store.lon])]),{padding:[28,28],maxZoom:14});
      else map.setView([state.center.lat,state.center.lon],13);
      say(matches.length?matches.length+" punti vendita "+state.brand+" entro "+(Number(radiusInput.value)/1000)+" km · cache locale":"Nessun punto vendita "+state.brand+" entro "+(Number(radiusInput.value)/1000)+" km. Prova ad allargare il raggio.",matches.length?"success":"warning",true);
      setTimeout(()=>map.invalidateSize(),120);
    }else if(activePosition)loadStores(activePosition);
  });
  const year=document.getElementById("year");if(year)year.textContent=String(new Date().getFullYear());
  if(window.L){initMap({lat:42.5,lon:12.5});map.setZoom(5);say("Scegli una città o usa la tua posizione, indica l'insegna e conferma.");const params=new URLSearchParams(location.search),requestedCity=params.get("city"),requestedBrand=params.get("brand");if(requestedBrand&&brandInput){brandInput.value=cleanText(requestedBrand,80);if(requestedCity){cityInput.value=cleanText(requestedCity,100);searchForm.requestSubmit();}else{say("Scegli una città per cercare "+brandInput.value+".");cityInput.focus();}}}
  else {say("La libreria della mappa non è disponibile. L’elenco dei negozi potrà essere caricato dopo una nuova ricerca.","error",true);}
})();