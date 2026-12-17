/* The official pages are copied intact after the personal plan; all processing is local. */
(function(root){
  "use strict";
  root.PlanAppendix={async merge(personal,lang){
    const lib=root.PDFLib;
    const original=root.PreparationAnnexes?.[lang];
    if(!lib||!original)throw new Error("Official checklist unavailable");
    const plan=await lib.PDFDocument.load(personal);
    const annex=await lib.PDFDocument.load(original);
    for(const page of await plan.copyPages(annex,annex.getPageIndices()))plan.addPage(page);
    return plan.save();
  }};
})(typeof window==="undefined"?globalThis:window);
