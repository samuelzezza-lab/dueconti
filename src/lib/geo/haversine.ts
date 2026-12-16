export type GeoPoint={lat:number|null|undefined;lng:number|null|undefined};
const RAD=Math.PI/180;
export function distanzaHaversineKm(a:GeoPoint,b:GeoPoint):number|null{
 if(a.lat==null||a.lng==null||b.lat==null||b.lng==null)return null;
 if(!Number.isFinite(a.lat)||!Number.isFinite(a.lng)||!Number.isFinite(b.lat)||!Number.isFinite(b.lng)||Math.abs(a.lat)>90||Math.abs(b.lat)>90||Math.abs(a.lng)>180||Math.abs(b.lng)>180)return null;
 const dLat=(b.lat-a.lat)*RAD,dLng=(b.lng-a.lng)*RAD;
 const h=Math.sin(dLat/2)**2+Math.cos(a.lat*RAD)*Math.cos(b.lat*RAD)*Math.sin(dLng/2)**2;
 return 6371.0088*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));
}
export type StrutturaOrdinabile<T extends GeoPoint> = T & {prezzo:number|null;sponsor:boolean};
export function ordinaStrutture<T extends GeoPoint>(rows:StrutturaOrdinabile<T>[],origine:GeoPoint,ordine:"vicino"|"prezzo"){
 return rows.map(r=>({...r,distanzaKm:distanzaHaversineKm(origine,r)})).sort((a,b)=>ordine==="prezzo"?(a.prezzo??Infinity)-(b.prezzo??Infinity):(a.distanzaKm??Infinity)-(b.distanzaKm??Infinity));
}
