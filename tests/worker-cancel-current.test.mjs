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
