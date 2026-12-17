// This endpoint accepts only fixed event and locale labels. No form data, identifiers,
// referrer, IP address, or full URLs are copied into the analytics dataset.
const locales=new Set(["fr","en","es","pt","tl","zh"]);
const events=new Set(["page_view","step_services","step_meeting","step_personal","step_download","pdf_click","pdf_generated","pdf_error","share_click"]);
const empty=status=>new Response(null,{status,headers:{"cache-control":"no-store"}});
async function readSmall(request){
 const size=request.headers.get("content-length");
 if(size!==null&&(!/^\d+$/.test(size)||Number(size)>128))return null;
 if(!request.body)return null;
 const reader=request.body.getReader(),decoder=new TextDecoder();let count=0,raw="";
 try{
  while(true){const {done,value}=await reader.read();if(done)break;count+=value.byteLength;if(count>128){await reader.cancel();return null;}raw+=decoder.decode(value,{stream:true});}
  return JSON.parse(raw+decoder.decode());
 }catch{return null;}finally{reader.releaseLock();}
}
export async function preparationMetrics(request,env){
 if(request.method!=="POST")return empty(405);
 const url=new URL(request.url);
 if(url.search||request.headers.get("origin")!==url.origin)return empty(403);
 if(request.headers.get("sec-gpc")==="1"||request.headers.get("dnt")==="1")return empty(204);
 if(!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type")||""))return empty(415);
 const data=await readSmall(request);
 if(!data||typeof data!=="object"||Array.isArray(data)||Object.keys(data).length!==2||
    !Object.hasOwn(data,"event")||!Object.hasOwn(data,"lang")||!events.has(data.event)||!locales.has(data.lang))return empty(400);
 if(!env.PREP_METRICS||!env.PREP_METRICS_LIMIT)return empty(503);
 try{
  // One global bucket; no IP or per-user identifier used for analytics rate limiting.
  if(!(await env.PREP_METRICS_LIMIT.limit({key:"preparation"})).success)return empty(429);
  env.PREP_METRICS.writeDataPoint({indexes:[data.lang+":"+data.event],blobs:[data.lang,data.event],doubles:[1]});
  return empty(204);
 }catch{return empty(503);}
}
