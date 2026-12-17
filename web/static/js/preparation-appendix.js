/* Keep the original government PDF as the base; insert personal pages before it locally. */
(function(root){
  "use strict";
  root.PlanAppendix={async merge(personal,lang){
    const lib=root.PDFLib;
    const original=root.PreparationAnnexes?.[lang];
    if(!lib||!original)throw new Error("Official checklist unavailable");
    const plan=await lib.PDFDocument.load(personal);
    const annex=await lib.PDFDocument.load(original,{updateMetadata:false});
    // Do not copy or redraw official pages. Keep their original page objects, fonts,
    // content streams and document resources, and insert only the InfoCivic pages.
    const pages=await annex.copyPages(plan,plan.getPageIndices());
    pages.forEach((page,index)=>annex.insertPage(index,page));
    annex.setTitle("InfoCivic - "+(root.PreparationI18n?.t("Mon plan d’urgence numérique",lang)??"Mon plan d’urgence numérique"));
    annex.setAuthor("InfoCivic");
    return annex.save({useObjectStreams:false});
  }};
})(typeof window==="undefined"?globalThis:window);
