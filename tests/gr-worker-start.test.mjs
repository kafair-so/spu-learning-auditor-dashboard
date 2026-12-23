import assert from 'node:assert/strict';
import fs from 'node:fs';
const u=fs.readFileSync(process.argv[2]||'audit-review.js','utf8');
for(const fail of [true,false]){
 const events=[];
 const run=Function("events","fail",`
 let workerRunning=false,workerStarting=false,workerStepBusy=false,workerResetting=false,workerReloading=false,workerStopResumeSupported,workerResumeRequested,workerStopRequested,workerRetry,workerNextSheetCheck,workerAuthPrompted,processedThisSession;
 const AuditWorker={ping:async()=>({}),enable:async()=>({})};
 const AuditApi={reconcileGr:async p=>{events.push(p.mode);if(fail)throw Error('verify_gr_sheet');return {count:124,retiredCount:14}}};
 const noop=()=>{},updateWorkerControls=noop,setWorkerMessage=noop,setWorkerProgress=noop,$=()=>({}),loadResults=noop,loadQueueOverview=noop,loadCourseCatalog=noop;
 const stopWorker=()=>events.push('stop'),scheduleWorker=()=>events.push('start');
 ${u.slice(u.indexOf("async function startWorker()"),u.indexOf("async function resetWorkerPanel()"))}
 return startWorker;`)(events,fail);
 await run();assert.deepEqual(events,['auto',fail?'stop':'start']);
}
console.log('PASS worker startup order and fail-closed conflict');
