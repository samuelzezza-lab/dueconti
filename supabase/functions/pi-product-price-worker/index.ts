import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
const timedFetch:typeof fetch=(input,init={})=>fetch(input,{...init,signal:AbortSignal.timeout(15000)});
function safeEqual(a:string,b:string){if(a.length!==b.length)return false;let diff=0;for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);return diff===0;}
async function sha(value:string){const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value));return [...new Uint8Array(bytes)].map(v=>v.toString(16).padStart(2,"0")).join("");}
const cents=(value:unknown)=>{const n=Number(value);return Number.isFinite(n)&&n>0?Math.round(n*100):null;};
const https=(value:unknown)=>{try{const u=new URL(String(value??""));return u.protocol==="https:"?u.toString():null;}catch{return null;}};
const normalize=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
const euroCurrency=(value:unknown)=>["EUR","€","EURO"].includes(String(value??"").toUpperCase())?"EUR":null;
const condition=(value:unknown)=>{const v=String(value??"").toLowerCase();if(v.includes("refurb")||v.includes("renewed")||v.includes("ricondiz"))return "refurbished";if(v.includes("open box")||v.includes("open-box"))return "open_box";if(v.includes("used")||v.includes("usato"))return "used";if(v.includes("new")||v==="nuovo")return "new";return "unknown";};
const availability=(value:unknown)=>{const v=String(value??"").toLowerCase();if(["in_stock","available","available_on_order","stock_on_order"].includes(v))return "in_stock";if(["out_of_stock","not_in_stock","unavailable"].includes(v))return "out_of_stock";if(["pre_order","preorder"].includes(v))return "preorder";return "unknown";};
async function getSecret(db:any,name:string){const {data,error}=await db.rpc("pi_product_get_provider_secret",{p_name:name});if(error)throw error;return typeof data==="string"&&data.length?data:null;}
let ebayToken:{value:string;expiresAt:number}|null=null;
async function getEbayToken(db:any){
 if(ebayToken&&ebayToken.expiresAt>Date.now()+60000)return ebayToken.value;
 const [id,secret]=await Promise.all([getSecret(db,"pi_ebay_client_id"),getSecret(db,"pi_ebay_client_secret")]);
 if(!id||!secret)throw new Error("provider_credentials_missing");
 const basic=btoa(id+":"+secret);
 const response=await fetch("https://api.ebay.com/identity/v1/oauth2/token",{method:"POST",headers:{Authorization:"Basic "+basic,"Content-Type":"application/x-www-form-urlencoded"},body:"grant_type=client_credentials&scope="+encodeURIComponent("https://api.ebay.com/oauth/api_scope"),signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw new Error("ebay_oauth_http_"+response.status);
 const body=await response.json();if(typeof body.access_token!=="string")throw new Error("ebay_oauth_invalid_response");
 ebayToken={value:body.access_token,expiresAt:Date.now()+Math.max(60,Number(body.expires_in)||7200)*1000};
 return ebayToken.value;
}
function identityMatches(product:any,offer:any,connector:string){
 const ids=product.identifiers??[];
 const gtin=ids.find((x:any)=>["GTIN","EAN","UPC"].includes(x.scheme))?.normalized_value;
 const mpn=ids.find((x:any)=>x.scheme==="MPN")?.value;
 if(connector==="ebay_browse"&&gtin&&offer.gtin&&String(offer.gtin).replace(/\D/g,"")!==gtin)return false;
 if(connector==="kelkoo_search"&&gtin){
  const code=offer.code??{};
  const candidate=String(offer.codeEan??offer.codeGtin??code.ean??code.gtin??"").replace(/\D/g,"");
  if(candidate&&candidate!==gtin)return false;
 }
 if(connector==="kelkoo_search"&&mpn){
  const code=offer.code??{};
  const candidate=String(offer.codeMpn??code.mpn??"").trim().toLowerCase();
  if(candidate&&candidate!==mpn.trim().toLowerCase())return false;
 }
 return true;
}
async function fetchEbay(db:any,product:any,source:any){
 const token=await getEbayToken(db),params=new URLSearchParams({limit:"50"});
 const ids=product.identifiers??[],gtin=ids.find((x:any)=>["GTIN","EAN","UPC"].includes(x.scheme))?.normalized_value;
 const mpn=ids.find((x:any)=>x.scheme==="MPN");
 if(gtin)params.set("gtin",gtin);
 else params.set("q",[product.brand,mpn?.value,product.model,product.title].filter(Boolean).join(" ").slice(0,100));
 const endpoint=new URL(source.base_url);endpoint.search=params.toString();
 const headers:Record<string,string>={"Authorization":"Bearer "+token,"X-EBAY-C-MARKETPLACE-ID":"EBAY_IT","Accept":"application/json"};
 const campaign=await getSecret(db,"pi_ebay_campaign_id");
 if(campaign)headers["X-EBAY-C-ENDUSERCTX"]="affiliateCampaignId="+campaign;
 const response=await fetch(endpoint.toString(),{headers,signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw new Error("ebay_browse_http_"+response.status);
 const body=await response.json(),items=Array.isArray(body.itemSummaries)?body.itemSummaries:[];
 return items.filter((x:any)=>identityMatches(product,x,"ebay_browse")).map((item:any)=>{
  const price=cents(item.price?.value),currency=euroCurrency(item.price?.currency);
  const shippingOption=Array.isArray(item.shippingOptions)?item.shippingOptions[0]:null;
  const shippingValue=shippingOption?.shippingCost?.value;
  const shippingCurrency=shippingOption?.shippingCost?.currency;
  const shipping=cents(shippingValue);
  const shippingKnown=shippingValue!==undefined&&shippingValue!==null&&euroCurrency(shippingCurrency);
  const original=cents(item.marketingPrice?.originalPrice?.value);
  const productUrl=https(item.itemWebUrl),affiliateUrl=https(item.itemAffiliateWebUrl);
  if(!price||!currency||!productUrl||!item.itemId||!shippingKnown)return null;
  const seller=String(item.seller?.username??"eBay seller").slice(0,150);
  return {external_offer_key:String(item.itemId),merchant_key:"ebay:"+seller.toLowerCase(),merchant_name:seller,offer_title:String(item.title??product.title).slice(0,300),condition:condition(item.condition),price_minor:price,shipping_minor:shipping??0,shipping_known:true,list_price_minor:original&&original>price?original:null,currency,availability:availability(item.estimatedAvailabilityStatus),product_url:productUrl,affiliate_url:affiliateUrl,image_url:https(item.image?.imageUrl),payload:{provider:"ebay_browse",shipping_known:true,condition_raw:item.condition??null}};
 }).filter(Boolean);
}
async function fetchKeepa(db:any,product:any,source:any){
 const key=await getSecret(db,"pi_keepa_api_key");if(!key)throw new Error("provider_credentials_missing");
 const ids=product.identifiers??[],asin=ids.find((x:any)=>x.scheme==="ASIN")?.normalized_value,gtin=ids.find((x:any)=>["GTIN","EAN","UPC"].includes(x.scheme))?.normalized_value;
 const code=asin??gtin;if(!code)throw new Error("keepa_requires_asin_or_gtin");
 const endpoint=new URL(source.base_url);endpoint.search=new URLSearchParams({key,domain:"8",code,stats:"1"}).toString();
 const response=await fetch(endpoint.toString(),{headers:{Accept:"application/json"},signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw new Error("keepa_http_"+response.status);
 const body=await response.json(),item=Array.isArray(body.products)?body.products[0]:null;
 if(!item?.asin)throw new Error("keepa_product_not_found");
 const current=Array.isArray(item.stats?.current)?item.stats.current:[];
 const amazonPrice=Number(current[0]),newPrice=Number(current[1]);
 const useAmazon=Number.isFinite(amazonPrice)&&amazonPrice>0;
 const selected=useAmazon?amazonPrice:Number.isFinite(newPrice)&&newPrice>0?newPrice:null;
 if(selected===null)return [];
 const asinValue=String(item.asin),url="https://www.amazon.it/dp/"+encodeURIComponent(asinValue);
 const merchant=useAmazon?"Amazon.it":"Marketplace Amazon.it (offerte nuove)";
 return [{external_offer_key:"amazon:"+asinValue+":"+(useAmazon?"amazon":"new-lowest"),merchant_key:useAmazon?"amazon.it":"amazon-marketplace",merchant_name:merchant,offer_title:String(item.title??product.title).slice(0,300),condition:"new",price_minor:selected,shipping_minor:0,shipping_known:false,list_price_minor:null,currency:"EUR",availability:"unknown",product_url:url,affiliate_url:null,image_url:https(item.imagesCSV?.split(",")[0]),payload:{provider:"keepa_api",asin:asinValue,shipping_known:false,price_series_source:useAmazon?"Keepa Amazon price":"Keepa lowest new offer",keepa_tokens_left:body.tokensLeft??null}}];
}
async function fetchKelkoo(db:any,product:any,source:any){
 const jwt=await getSecret(db,"pi_kelkoo_publisher_jwt");if(!jwt)throw new Error("provider_credentials_missing");
 const ids=product.identifiers??[],gtin=ids.find((x:any)=>["GTIN","EAN","UPC"].includes(x.scheme))?.normalized_value,mpn=ids.find((x:any)=>x.scheme==="MPN")?.value;
 const endpoint=new URL(source.base_url);
 const params=new URLSearchParams({country:"it",query:[product.brand,mpn,product.model,product.title].filter(Boolean).join(" ").slice(0,140),pageSize:"50",page:"1",sortBy:"totalPrice",sortDirection:"asc",fieldsAlias:"minimal",additionalFields:"codeEan,codeMpn,codeGtin,priceWithoutRebate,deliveryCost,availabilityStatus,condition,brandName,merchantName,imageUrl,offerUrlLandingUrl,offerUrlTrackedUrl"});
 if(gtin)params.append("filterBy","codeEan:"+gtin);
 endpoint.search=params.toString();
 const response=await fetch(endpoint.toString(),{headers:{Authorization:"Bearer "+jwt,Accept:"application/json","Accept-Encoding":"gzip"},signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw new Error("kelkoo_search_http_"+response.status);
 const body=await response.json(),offers=Array.isArray(body.offers)?body.offers:[];
 return offers.filter((x:any)=>identityMatches(product,x,"kelkoo_search")).map((offer:any)=>{
  const price=cents(offer.price),currency=euroCurrency(offer.currency);
  const total=cents(offer.totalPrice),shipping=total&&price?Math.max(0,total-price):cents(offer.deliveryCost);
  const productUrl=https(offer.goUrl??offer.offerUrlTrackedUrl??offer.offerUrl?.trackedUrl);
  const landing=https(offer.offerUrlLandingUrl??offer.offerUrl?.landingUrl);
  const offerId=String(offer.offerId??"");
  if(!price||!currency||!productUrl||!offerId)return null;
  const merchant=String(offer.merchantName??offer.merchant?.name??offer.sellerName??"Kelkoo merchant").slice(0,150);
  const original=cents(offer.priceWithoutRebate);
  return {external_offer_key:"kelkoo:"+offerId,merchant_key:"kelkoo:"+String(offer.merchantId??offer.merchant?.id??merchant).toLowerCase(),merchant_name:merchant,offer_title:String(offer.title??product.title).slice(0,300),condition:condition(offer.condition),price_minor:price,shipping_minor:shipping??0,shipping_known:shipping!==null,list_price_minor:original&&original>price?original:null,currency,availability:availability(offer.availabilityStatus),product_url:productUrl,affiliate_url:productUrl,image_url:https(offer.imageUrl??offer.images?.[0]?.url),payload:{provider:"kelkoo_search",shipping_known:shipping!==null,landing_url:landing,code_ean:offer.codeEan??offer.code?.ean??null,code_mpn:offer.codeMpn??offer.code?.mpn??null,discount_percent:offer.rebatePercentage??null}};
 }).filter(Boolean);
}
async function saveOffers(db:any,product:any,source:any,offers:any[]){
 let inserted=0;
 for(const offer of offers){
  const observedAt=new Date().toISOString();
  const checksum=await sha(JSON.stringify({source:source.id,product:product.id,key:offer.external_offer_key,price:offer.price_minor,shipping:offer.shipping_minor,list:offer.list_price_minor,currency:offer.currency,condition:offer.condition,availability:offer.availability,url:offer.product_url}));
  const row={product_id:product.id,source_id:source.id,...offer,observed_at:observedAt,last_seen_at:observedAt,source_updated_at:observedAt,is_active:true,checksum,updated_at:observedAt};
  const {error}=await db.from("pi_product_offers").upsert(row,{onConflict:"source_id,external_offer_key"});
  if(error)throw error;
  inserted++;
 }
 return inserted;
}
Deno.serve(async req=>{
 if(req.method!=="POST")return json({error:"Method not allowed"},405);
 const url=Deno.env.get("SUPABASE_URL"),key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!url||!key)return json({error:"Backend unavailable"},503);
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:timedFetch}});
 const supplied=req.headers.get("x-engine-secret")??"";
 const {data:expected,error:secretError}=await db.rpc("pi_engine_get_worker_secret");
 if(secretError||typeof expected!=="string"||!safeEqual(supplied,expected))return json({error:"Unauthorized"},401);
 try{
  const {data:enqueued,error:enqueueError}=await db.rpc("pi_product_enqueue_due_refreshes",{p_limit:100});
  if(enqueueError)throw enqueueError;
  const {data:jobs,error:queueError}=await db.rpc("pi_product_read_refresh_jobs",{p_limit:25});
  if(queueError)throw queueError;
  let processed=0,offersSaved=0,failed=0,archived=0;
  for(const job of (jobs??[]) as any[]){
   const msgId=Number(job.msg_id),readCount=Number(job.read_ct)||1;
   let runId:string|null=null;
   try{
    const productId=String(job.message?.product_id??""),sourceId=String(job.message?.source_id??"");
    const [{data:source,error:sourceError},{data:product,error:productError}]=await Promise.all([
     db.from("pi_engine_sources").select("id,source_key,connector,base_url,enabled,permission_status,interval_minutes").eq("id",sourceId).maybeSingle(),
     db.from("pi_products").select("id,title,brand,model,normalized_title,attributes,identifiers:pi_product_identifiers(scheme,value,normalized_value,brand)").eq("id",productId).maybeSingle()
    ]);
    if(sourceError||productError)throw sourceError??productError;
    if(!source||!product||!source.enabled||source.permission_status!=="approved_limited"){
     await db.rpc("pi_product_archive_refresh_job",{p_msg_id:msgId});archived++;continue;
    }
    const run=await db.from("pi_engine_runs").insert({source_id:source.id,status:"running",diagnostics:{product_id:product.id,connector:source.connector}}).select("id").single();
    if(run.error)throw run.error;
    runId=run.data.id;
    let offers:any[]=[];
    if(source.connector==="ebay_browse")offers=await fetchEbay(db,product,source);
    else if(source.connector==="keepa_api")offers=await fetchKeepa(db,product,source);
    else if(source.connector==="kelkoo_search")offers=await fetchKelkoo(db,product,source);
    else throw new Error("connector_requires_feed_import_worker");
    const saved=await saveOffers(db,product,source,offers);
    offersSaved+=saved;
    const completedAt=new Date().toISOString();
    const staleBefore=new Date(Date.now()-Math.max(720,Number(source.interval_minutes||360)*2)*60000).toISOString();
    const {error:staleError}=await db.from("pi_product_offers").update({is_active:false,updated_at:completedAt}).eq("product_id",product.id).eq("source_id",source.id).lt("last_seen_at",staleBefore);
    if(staleError)throw staleError;
    const scheduleId=String(job.message?.schedule_id??"");
    if(scheduleId){
     const {error:scheduleError}=await db.from("pi_product_refresh_schedule").update({last_refresh_at:completedAt,consecutive_failures:0,last_error_code:null,updated_at:completedAt}).eq("id",scheduleId);
     if(scheduleError)throw scheduleError;
    }
    const {error:runUpdateError}=await db.from("pi_engine_runs").update({status:"succeeded",completed_at:completedAt,fetched_count:offers.length,inserted_count:saved,diagnostics:{product_id:product.id,connector:source.connector}}).eq("id",run.data.id);
    if(runUpdateError)throw runUpdateError;
    const {error:deleteError}=await db.rpc("pi_product_delete_refresh_job",{p_msg_id:msgId});if(deleteError)throw deleteError;
    processed++;
   }catch(error){
    failed++;
    const code=error instanceof Error?error.message.slice(0,100):"provider_error";
    if(runId){const {error:runFailError}=await db.from("pi_engine_runs").update({status:"failed",completed_at:new Date().toISOString(),error_code:code}).eq("id",runId);if(runFailError)console.warn("product_run_status_update_failed");}
    console.warn("product_refresh_failed",{msg_id:msgId,attempt:readCount,code});
    const scheduleId=String(job.message?.schedule_id??"");
    if(scheduleId){
     const {data:schedule}=await db.from("pi_product_refresh_schedule").select("consecutive_failures,interval_minutes").eq("id",scheduleId).maybeSingle();
     if(schedule){
      const failures=(Number(schedule.consecutive_failures)||0)+1;
      const backoff=Math.min(10080,Math.max(360,Number(schedule.interval_minutes)||360)*Math.min(16,2**Math.min(4,failures)));
      await db.from("pi_product_refresh_schedule").update({consecutive_failures:failures,last_error_code:code,next_refresh_at:new Date(Date.now()+backoff*60000).toISOString(),updated_at:new Date().toISOString()}).eq("id",scheduleId);
     }
    }
    if(readCount>=8){const {error:archiveError}=await db.rpc("pi_product_archive_refresh_job",{p_msg_id:msgId});if(!archiveError)archived++;}
   }
  }
  return json({status:"ok",enqueued:enqueued??0,read:(jobs??[]).length,processed,offersSaved,failed,archived});
 }catch(error){
  console.error("pi-product-price-worker",error);
  return json({error:"price_worker_failed"},500);
 }
});
