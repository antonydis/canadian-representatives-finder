// Run after npm run build, with Chromium and Playwright available.
// PREP_TEST_URL optionally points to an already running static server.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const {PDFDocument}=require("pdf-lib");
(async()=>{
 const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:["--no-sandbox"]});
 try{
  const context=await browser.newContext({viewport:{width:375,height:812},isMobile:true,hasTouch:true,acceptDownloads:true});
  const page=await context.newPage(),requests=[],errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>requests.push({url:r.url(),body:r.postData()}));
  const base=process.env.PREP_TEST_URL||"http://127.0.0.1:8765";
  await page.goto(base+"/fr/preparation/numerique/");
  await page.locator("#skip-location").click();
  await page.locator("#hospital-0").fill("Hôpital exemple");
  assert(Number(await page.locator("#completion-meter").getAttribute("value"))>0);
  await page.locator("#next-1").click();await page.locator("#meeting1-0").fill("Bibliothèque exemple");
  await page.locator("#next-2").click();await page.locator("#manual-edit").click();
  await page.locator("#manual-contact1-0").fill("PRIVATE-TEST-839");
  await page.locator(".language-picker summary").click();
  await page.locator('[data-language="en"]').click();
  assert(page.url().includes("/en/preparation/numerique/"));
  assert.equal(await page.locator("#manual-contact1-0").inputValue(),"PRIVATE-TEST-839");
  assert.equal(await page.locator("#hospital-0").inputValue(),"Hôpital exemple");
  assert.match(await page.locator("#manual-title").innerText(),/My personal plan/);
  assert.equal(await page.locator("#manual-medical-0").count(),0);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  await page.locator("#next-3").click();
  assert.match(await page.locator("#print").innerText(),/Download my plan/);
  await context.setOffline(true);
  const promise=page.waitForEvent("download");await page.locator("#print").click();
  const download=await promise;const data=fs.readFileSync(await download.path());
  assert.equal((await PDFDocument.load(data)).getPageCount(),4);
  fs.writeFileSync("/tmp/infocivic-en-test.pdf",data);
  await page.locator(".language-picker summary").click();
  await page.locator('[data-language="fr"]').click();
  const fr=page.waitForEvent("download");await page.locator("#print").click();
  const frDownload=await fr;const frData=fs.readFileSync(await frDownload.path());
  assert.equal((await PDFDocument.load(frData)).getPageCount(),5);
  fs.writeFileSync("/tmp/infocivic-fr-test.pdf",frData);
  assert(!requests.some(r=>JSON.stringify(r).includes("PRIVATE-TEST-839")));
  assert.deepEqual(await page.evaluate(()=>[localStorage.length,sessionStorage.length]),[0,0]);
  assert.deepEqual(errors,[]);
  await context.setOffline(false);
  await page.goto(base+"/en/preparation/numerique/");
  assert.equal(await page.locator("html").getAttribute("lang"),"en-CA");
  assert.match(await page.locator("h1").innerText(),/My digital emergency plan/);
  await page.locator("#skip-download").click();
  assert.match(await page.locator("#download-title").innerText(),/Download my plan/);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  await page.screenshot({path:"/tmp/infocivic-mobile.png",fullPage:true});
  console.log("FR/EN, mobile, local draft, no personal requests, offline PDF 4/5 pages: OK");
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
