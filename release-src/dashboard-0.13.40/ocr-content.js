(() => {
  // OCR is deliberately local to the browser.  It is used only for a small,
  // clearly-labelled set of assignment instruction images; no course image or
  // text is sent to another service.
  const asset = (path) => chrome.runtime.getURL(path);
  const timeout = (promise, milliseconds) => Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error("OCR_TIMEOUT")), milliseconds))
  ]);
  const cache = new Map();
  let workerPromise;

  const worker = async () => {
    if (!globalThis.Tesseract) throw new Error("OCR_ENGINE_UNAVAILABLE");
    workerPromise ||= globalThis.Tesseract.createWorker("tha+eng+jpn+chi_sim+chi_tra", 1, {
      workerPath: asset("vendor/worker.min.js"),
      corePath: asset("vendor"),
      langPath: asset("vendor/lang"),
      workerBlobURL: false,
      gzip: false,
      cacheMethod: "none",
      logger: () => {}
    });
    return workerPromise;
  };

  let instructorWorker;
  const instructorCache=new Map();
  globalThis.dlearningOcr = {
    async readImage(image,{retry=false,cacheKey=""}={}){
      const key=cacheKey||image.currentSrc||image.src;
      if(!key)return {status:"unavailable"};
      if(!retry&&instructorCache.has(key))return instructorCache.get(key);
      const task=(async()=>{
        let engine;
        try{
          instructorWorker ||= globalThis.Tesseract.createWorker("tha+eng",1,{
            workerPath:asset("vendor/worker.min.js"),corePath:asset("vendor"),
            langPath:asset("vendor/lang"),workerBlobURL:false,gzip:false,cacheMethod:"none"
          });
          engine=await timeout(instructorWorker,11000);
          const result=await timeout(engine.recognize(image,{}, {text:true}),7500);
          const text=String(result?.data?.text||"").trim().slice(0,2500);
          return {status:text?"read":"unclear",text,confidence:Number(result?.data?.confidence)||0};
        }catch(error){
          const failed=instructorWorker;
          instructorWorker=null;
          failed?.then(worker=>worker.terminate()).catch(()=>{});
          return {status:/TIMEOUT/.test(String(error))?"timeout":"unavailable"};
        }
      })();
      instructorCache.set(key,task);
      return task;
    },
    async readAssignmentImage(image) {
      const key = image.currentSrc || image.src || image.getAttribute?.("data-src") || image.getAttribute?.("data-lazy-src");
      if (!key) return { status:"unavailable", reason:"ไม่พบที่อยู่ของภาพ" };
      if (cache.has(key)) return cache.get(key);
      const task = (async () => {
        try {
          await image.decode?.().catch(() => {});
          const ocrWorker = await timeout(worker(), 12000);
          const result = await timeout(ocrWorker.recognize(image, {}, { text:true }), 18000);
          const text = String(result?.data?.text || "").replace(/\s+/g, " ").trim();
          const confidence = Math.round(Number(result?.data?.confidence || 0));
          return text ? { status:"read", text:text.slice(0, 1800), confidence } : { status:"unclear", reason:"อ่านข้อความจากภาพไม่ได้" };
        } catch (error) {
          const code = String(error?.message || error);
          return { status:code.includes("TIMEOUT") ? "timeout" : "unavailable", reason:code.includes("TIMEOUT") ? "อ่านภาพเกินเวลาที่กำหนด" : "ระบบอ่านข้อความจากภาพยังไม่พร้อม" };
        }
      })();
      cache.set(key, task);
      return task;
    }
  };
})();
