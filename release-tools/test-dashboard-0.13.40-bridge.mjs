import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const listeners=[];
const values={};
const storage={
 get:async keys=>Object.fromEntries((Array.isArray(keys)?keys:[keys]).filter(key=>key in values).map(key=>[key,values[key]])),
 set:async updates=>Object.assign(values,updates),
 remove:async()=>{}
};
globalThis.chrome={
  storage:{local:storage,session:storage},
  tabs:{onRemoved:{addListener(){}}},
  permissions:{request:async()=>true},
  runtime:{
    getManifest:()=>({version:"0.13.40"}),
    onMessage:{addListener:fn=>listeners.push(fn)}
  }
};
await import("../build/dashboard-0.13.40/background.js");
const runtime=async message=>new Promise(resolve=>{
  const pending=listeners[0](message,{},resolve);
  if(!pending)queueMicrotask(()=>{});
});
const events=[];
const origin="https://kafair-so.github.io";
const window={
  addEventListener:(name,callback)=>events.push(callback),
  postMessage:data=>{for(const callback of events)callback({source:window,origin,data});}
};
const context={window,location:{origin},chrome:{runtime:{sendMessage:runtime}},crypto,setTimeout,clearTimeout,URL};
vm.createContext(context);
vm.runInContext(fs.readFileSync(new URL("../build/dashboard-0.13.40/dashboard-worker-bridge.js",import.meta.url),"utf8"),context);
vm.runInContext(fs.readFileSync(new URL("../audit-worker.js",import.meta.url),"utf8"),context);
const ping=await window.AuditWorker.ping();
assert.equal(ping.ok,true);
assert.equal(ping.version,"0.13.40");
assert.equal(ping.publishingEnabled,true);
const enable=await window.AuditWorker.enable();
assert.equal(enable.granted,true);
const job={jobId:"test-job",courseId:"123",courseUrl:"https://dlearning.spu.ac.th/course/view.php?id=123",courseType:"GR",courseProfile:"691GR-APM438",criteriaMode:"legacy_12569",semesterCode:"1/2569"};
values.centralWorkerState={status:"running",job};
const start=await window.AuditWorker.start(job);
assert.equal(start.ok,true);
assert.equal(start.started,false);
values.centralWorkerState={status:"result_ready",job,result:{auditorVersion:"0.13.40",auditId:"fixture",evidenceSnapshot:{activities:[]}}};
const status=await window.AuditWorker.status();
assert.equal(status.state.result.auditorVersion,"0.13.40");
await assert.rejects(()=>window.AuditWorker.acknowledge("wrong-job"),/รหัสงาน/);
assert.equal(values.centralWorkerState.status,"result_ready");
await assert.rejects(()=>window.AuditWorker.start({...job,jobId:"another-job"}),/รอส่ง/);
await window.AuditWorker.acknowledge(job.jobId);
assert.equal(values.centralWorkerState.status,"idle");
await assert.rejects(()=>window.AuditWorker.start({}),/ข้อมูลคิวกลาง/);
const {emptyCentralResult,failedCentralResult}=await import("../build/dashboard-0.13.40/central-worker-contract.js");
assert.equal(emptyCentralResult(job).threshold,70);
assert.equal(failedCentralResult(job,Error("fixture")).threshold,70);
assert.equal(emptyCentralResult({...job,gnTrack:"practical"}).threshold,40);
const manifest=JSON.parse(fs.readFileSync(new URL("../build/dashboard-0.13.40/manifest.json",import.meta.url),"utf8"));
assert(manifest.content_scripts.some(entry=>entry.js.includes("dashboard-worker-bridge.js")&&entry.matches.includes("https://kafair-so.github.io/spu-learning-auditor-dashboard/*")));
const blockedEvents=[];
vm.runInNewContext(fs.readFileSync(new URL("../build/dashboard-0.13.40/dashboard-worker-bridge.js",import.meta.url),"utf8"),{
 location:{origin:"https://example.com"},window:{addEventListener:fn=>blockedEvents.push(fn)}
});
assert.equal(blockedEvents.length,0);
console.log("Dashboard page → packaged bridge → service worker passed. Version, permissions, worker handoff, result delivery, acknowledgement, pending-result protection and origin guard verified with mock browser APIs.");
