import fs from "node:fs";
const b=fs.readFileSync("supabase/functions/api/index.ts","utf8");
const source=b.slice(b.indexOf("async function workerJobState("),b.indexOf("async function clearQueuedJobs("));
let count=0;
const assertions=await (async()=>{
const assert=(x,msg)=>{if(!x)throw new Error(msg);count++};
const make=(status,group="GR",race=null)=>{
 let row={job_id:"j",course_id:"c",status,job_key:"selected:legacy",last_error:null};
 const writes=[];
 const db={from(table){if(table!=="audit_jobs")throw Error("wrong table");let mode="select",patch=null,eqs=[];const q={select(){return q},update(p){mode="update";patch=p;return q},eq(k,v){eqs.push([k,v]);return q},async maybeSingle(){if(mode==="update"&&race)row.status=race;if(!eqs.every(([k,v])=>row[k]===v))return {data:null};if(mode==="update"){writes.push({...patch});row={...row,...patch};}return {data:{...row}}}};return q;}};
 const reviewer=async()=>({email:"reviewer@example.invalid"});
 const assertGrCourse=async()=>{if(group!=="GR")throw Error("outside_gr_audit_scope")};
 const api=new Function("db","reviewer","assertGrCourse",source+";return {workerJobState,cancelRunningJob};")(db,reviewer,assertGrCourse);
 return {api,writes,get row(){return row}};
};
let t=make("running");
let result=await t.api.cancelRunningJob({}, "j");assert(result.cancelled,"running canceled");assert(t.row.status==="cancelled","terminal status");assert(t.row.job_key==="cancelled:j","key retired");assert(t.row.lease_expires_at===null,"lease cleared");assert(t.writes.length===1,"one mutation");assert((await t.api.cancelRunningJob({},"j")).cancelled&&t.writes.length===1,"idempotent");assert((await t.api.workerJobState({},"j")).cancelled,"query exact cancellation");
t=make("completed");let err;try{await t.api.cancelRunningJob({},"j")}catch(e){err=e}assert(err?.status===409&&err.message==="job_already_completed"&&!t.writes.length,"completed preserved");
t=make("queued");err=null;try{await t.api.cancelRunningJob({},"j")}catch(e){err=e}assert(err?.status===409&&!t.writes.length,"queued unchanged");
t=make("running","GS");err=null;try{await t.api.cancelRunningJob({},"j")}catch(e){err=e}assert(err&&!t.writes.length,"scope");
t=make("running","GR","completed");err=null;try{await t.api.cancelRunningJob({},"j")}catch(e){err=e}assert(err?.message==="job_already_completed"&&!t.writes.length,"commit wins race");
t=make("running","GR","cancelled");assert((await t.api.cancelRunningJob({},"j")).cancelled&&!t.writes.length,"concurrent cancel idempotent");
return count;
})();
console.log(`${assertions} cancellation API assertions passed`);


const ui=fs.readFileSync("audit-review.js","utf8");
const cancelSource=ui.slice(ui.indexOf("  async function cancelCurrentWorkerJob()"),ui.indexOf("  async function startWorker()"));
const stepSource=ui.slice(ui.indexOf("  async function runWorkerStep()"),ui.indexOf("  function stopWorker("));
let uiCount=0;
const check=(v,m)=>{if(!v)throw Error(m);uiCount++;};
const make=(state,central="cancelled",ok=true)=>{
  let calls=[],workerObserved=state,workerCancelling=false,workerSubmitting=false,workerEpoch=0,workerRunning=true,workerStopRequested=false,workerRetry=null,workerTimer=null,workerClaimed=null,workerStepBusy=false,workerStarting=false,workerResetting=false,processedThisSession=0;
  const cancelledWorkerJobs=new Set(),confirm=()=>ok,uiText=x=>x,clearTimeout=()=>{},updateWorkerControls=()=>{},setWorkerProgress=()=>{},setWorkerMessage=(msg)=>calls.push(["message",msg]),loadQueueOverview=async()=>{},scheduleWorker=()=>{},refreshWorkerStatus=async()=>workerObserved,stopWorker=msg=>{workerRunning=false;calls.push(["stop",msg])};
  const AuditApi={cancelRunningJob:async id=>{calls.push(["cancel",id]);return {cancelled:true,jobId:id}},workerJobState:async id=>({status:central,cancelled:central==="cancelled"}),submitResult:async()=>{calls.push(["submit"]);throw Error("unexpected submit")}};
  const AuditWorker={acknowledge:async id=>{calls.push(["ack",id]);}};
  const OOEAuth={isSessionError:()=>false};
  return {cancel:eval("("+cancelSource.trim()+")"),step:eval("("+stepSource.trim()+")"),calls, get running(){return workerRunning}};
};
const active={status:"running",job:{jobId:"j",courseCode:"IAI239"}};
let u=make(active);await u.cancel();check(u.calls.some(x=>x[0]==="cancel"&&x[1]==="j"),"target job");check(!u.running,"pause");check(!u.calls.some(x=>x[0]==="ack"||x[0]==="submit"),"no ack while still running");
u=make({...active,status:"result_ready",result:{group:"GR"}});await u.cancel();check(u.calls.some(x=>x[0]==="ack"),"discard only result ready");check(!u.calls.some(x=>x[0]==="submit"),"no submit on cancel");
u=make(active,"cancelled",false);await u.cancel();check(u.running&&!u.calls.length,"confirmation decline");
u=make({...active,status:"result_ready",result:{group:"GR"}});await u.step();check(u.calls.some(x=>x[0]==="ack")&&!u.calls.some(x=>x[0]==="submit"),"reconnect discard canceled result");
u=make(active);await u.step();check(u.running&&!u.calls.some(x=>x[0]==="ack"),"wait for cancelled active scan without falsely acknowledging it");
console.log(uiCount+" cancellation UI assertions passed (mock I/O)");
