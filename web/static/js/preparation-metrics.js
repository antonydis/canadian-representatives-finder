/* First-party counts only. No persistent ID, cookies, URL parameters or form text. */
(function(root){
 "use strict";
 const seen=new Set();
 const allowed=()=>{
  try{
   const n=root.navigator;
   if(n?.globalPrivacyControl||n?.doNotTrack==="1"||root.doNotTrack==="1"||n?.onLine===false)return false;
   return root.localStorage?.getItem("infocivic-analytics-choice")!=="no"&&root.localStorage?.getItem("infocivic-analytics-consent")!=="no";
  }catch{return false;}
 };
 function event(name,lang,once=false){
  if(!allowed())return;
  const key=lang+":"+name;
  if(once&&seen.has(key))return;
  if(once)seen.add(key);
  // Sending is intentionally best effort; offline PDF generation never waits for it.
  try{
   void root.fetch("/api/preparation/metrics",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({event:name,lang}),credentials:"omit",referrerPolicy:"no-referrer",
    mode:"same-origin",keepalive:true}).catch(()=>{});
  }catch{}
 }
 root.PreparationMetrics={event};
})(window);
