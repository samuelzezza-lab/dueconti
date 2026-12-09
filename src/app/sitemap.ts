import type {MetadataRoute} from "next";
export const dynamic="force-dynamic";
const base=(process.env.NEXT_PUBLIC_SITE_URL||"https://prezzospesa.it").replace(/\\/$/,"");
const headers=()=>({apikey:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||"",authorization:"Bearer "+(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY||"")});
async function rows(path:string):Promise<any[]>{const url=process.env.NEXT_PUBLIC_SUPABASE_URL;if(!url||!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)return [];try{const r=await fetch(url+"/rest/v1/"+path,{headers:headers(),cache:"no-store"});if(!r.ok)return [];return await r.json();}catch{return [];}}
const slug=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 if(!base)return [];
 const [attese,prezzi]=await Promise.all([
 rows("tempi_attesa?select=regione,prestazioni(slug)&stato_dato=eq.ufficiale"),
 rows("prezzi_privati?select=comune_istat_code,prestazioni(slug),strutture(comune,codice_istat_comune)&verificato=eq.true&approvato=eq.true")
 ]);
 const urls=new Map<string,MetadataRoute.Sitemap[number]>();
 urls.set(base,{url:base,changeFrequency:"daily",priority:1});
 for(const path of ["/categorie/sanita","/categorie/dentisti","/categorie/veterinari","/categorie/auto","/categorie/casa","/categorie/energia","/radar","/metodo","/operatori/adesione"]){urls.set(path,{url:base+path,changeFrequency:"weekly",priority:path.startsWith("/categorie/")?0.8:0.6});}
 for(const r of attese){const p=r.prestazioni?.slug,reg=r.regione;if(p&&reg){const path="/attese/"+slug(p)+"/"+slug(reg);urls.set(path,{url:base+path,changeFrequency:"weekly",priority:.7});}}
 for(const r of prezzi){const p=r.prestazioni?.slug,comune=r.strutture?.comune;if(p&&comune){const path="/prezzi/"+slug(p)+"/"+slug(comune);urls.set(path,{url:base+path,lastModified:new Date(),changeFrequency:"weekly",priority:.7});}}
 return [...urls.values()];
}
