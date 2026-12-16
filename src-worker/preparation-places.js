/** Optional public-place lookup. Only public-place autocomplete queries reach Geoapify. */
const reply=(data,status=200)=>Response.json(data,{status,headers:{"cache-control":"no-store","x-content-type-options":"nosniff"}});
const clean=(s,n=200)=>typeof s==="string"?s.replace(/[—–]/g,"-").replace(/\s+/g," ").trim().slice(0,n):"";
const validPhone=s=>typeof s==="string"&&/^(?:\+?1[ .-]?)?\(?[2-9]\d{2}\)?[ .-]?\d{3}[ .-]?\d{4}$/.test(s.trim())?s.trim():"";
const idPattern=/^[a-f0-9]{20,220}$/i;
export function placesConfigured(env){return Boolean(env.GEOAPIFY_API_KEY&&env.PREP_PLACES_USER_LIMIT&&env.PREP_PLACES_GLOBAL_LIMIT);}
function normalize(p){
 if(!p||p.country_code!=="ca"||!["quebec","québec","qc","ca-qc"].includes(String(p.state_code||p.state||"").toLowerCase())&& !["quebec","québec"].includes(String(p.state||"").toLowerCase()))return null;
 const address=clean(p.formatted),name=clean(p.name||p.address_line1,100),id=p.place_id;
 if(!address||!name||typeof id!=="string"||!idPattern.test(id))return null;
 if(!["amenity","building","street","unknown"].includes(p.result_type)&&!p.categories?.length)return null;
 return {name,address,phone:validPhone(p.contact?.phone||p.datasource?.raw?.["contact:phone"]||p.datasource?.raw?.phone),place_id:id,source:"https://www.geoapify.com/",postal_code:clean(p.postcode,10),provider:"geoapify"};
}
export async function preparationPlaces(request,env,fetcher=fetch){
 if(request.method!=="POST")return reply({error:"method_not_allowed"},405);
 if(!placesConfigured(env))return reply({error:"not_configured"},503);
 let body;try{
  const reader=request.body?.getReader();if(!reader)return reply({error:"invalid_request"},400);
  let chunks=[],size=0;while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>512){await reader.cancel();return reply({error:"invalid_request"},400);}chunks.push(value);}
  const bytes=new Uint8Array(size);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}body=JSON.parse(new TextDecoder().decode(bytes));
 }catch{return reply({error:"invalid_request"},400);}
 if(!body||typeof body!=="object"||Array.isArray(body)||Object.keys(body).some(k=>!["query","city","place_id"].includes(k)))return reply({error:"invalid_request"},400);
 const detail=Object.hasOwn(body,"place_id"),query=clean(body.query,100),city=clean(body.city,70);
 if(detail?(typeof body.place_id!=="string"||!idPattern.test(body.place_id)||Object.keys(body).length!==1):(!query||query.length<3||typeof body.query!=="string"||body.query.length>100||(body.city!==undefined&&(typeof body.city!=="string"||body.city.length>70))))return reply({error:"invalid_request"},400);
 try{
  const rates=await Promise.all([env.PREP_PLACES_USER_LIMIT.limit({key:request.headers.get("CF-Connecting-IP")||"unknown"}),env.PREP_PLACES_GLOBAL_LIMIT.limit({key:"preparation_places"})]);
  if(rates.some(r=>!r.success))return reply({error:"rate_limit"},429);
  const url=new URL(detail?"https://api.geoapify.com/v2/place-details":"https://api.geoapify.com/v1/geocode/autocomplete");
  url.searchParams.set("apiKey",env.GEOAPIFY_API_KEY);
  if(detail){url.searchParams.set("id",body.place_id);url.searchParams.set("features","details");}
  else{
   url.searchParams.set("text",query+(city?", "+city:"")+", Québec, Canada");
   url.searchParams.set("filter","countrycode:ca");url.searchParams.set("lang","fr");url.searchParams.set("format","json");url.searchParams.set("limit","6");
  }
  const res=await fetcher(url.href,{signal:AbortSignal.timeout(5000),headers:{accept:"application/json"}});
  if(!res.ok)return reply({error:"unavailable"},503);
  const data=await res.json();
  if(detail){
   const props=data.features?.find(f=>f.properties?.place_id===body.place_id&&f.properties?.feature_type==="details")?.properties;
   // Details are only used to fill the phone for the exact selected place.
   return reply({phone:props?validPhone(props.contact?.phone||props.datasource?.raw?.["contact:phone"]||props.datasource?.raw?.phone):""});
  }
  return reply({places:(Array.isArray(data.results)?data.results:[]).map(normalize).filter(Boolean).slice(0,6)});
 }catch{return reply({error:"unavailable"},503);}
}
