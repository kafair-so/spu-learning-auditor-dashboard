import assert from "node:assert/strict";
import fs from "node:fs";
const src=fs.readFileSync(process.argv[2]||"supabase/functions/api/index.ts","utf8");
const ui=fs.readFileSync(process.argv[3]||"audit-review.js","utf8");
let outcome, attempt, mode;
const run=Function("fetch","grSheetRpc",`
const SHEET_STATUS_WEBHOOK_URL="stub",SHEET_STATUS_WEBHOOK_SECRET="stub",STATUS_SPREADSHEET_ID="stub",AUDIT_EVIDENCE_BASE_URL="stub";
${src.slice(src.indexOf("const SHEET_WEBHOOK_TIMEOUT_MS"),src.indexOf("const SHEET_READBACK_TIMEOUT_MS"))}
${src.slice(src.indexOf("async function syncSheetStatusSafely"),src.indexOf("async function grSheetRpc"))}
${src.slice(src.indexOf("async function processGrSheetSync"),src.indexOf("async function queuePublishedGrSync"))}
return processGrSheetSync;`)(async (_,req)=>{
 if(mode==="timeout")throw new DOMException("timeout","TimeoutError");
 const data=JSON.parse(req.body);
 return {ok:true,json:async()=>({...data,ok:true,verified:true,...(mode==="wrong"?{resultStatus:"ผ่าน"}:mode==="missing"?{contentStatus:null}:mode==="link"?{evidenceUrl:"wrong"}:mode==="identity"?{courseId:"other"}:mode==="duplicate"?{ok:false,error:"duplicate_course_id"}:{})})};
},async (name,p)=>{
 if(name==="claim_gr_sheet_sync")return {course_id:"962",target_status:"has_content",attempts:attempt,lease_token:"a",run_id:"r"};
 assert.equal(name,"finish_gr_sheet_sync");outcome=p;return {state:p.p_outcome};
});
for(const [n,m,state] of [[1,"timeout","pending"],[4,"timeout","pending"],[5,"timeout","blocked"],[21,"timeout","blocked"],[5,"ok","verified"],[1,"duplicate","blocked"],...[ "wrong","missing","link","identity"].map(m=>[1,m,"pending"])]){
 attempt=n;mode=m;assert.equal((await run()).state,state);
 if(m==="timeout")assert.equal(outcome.p_hold_lease,true);
}
const node={};
const render=Function("$",ui.slice(ui.indexOf("function renderSheetSyncSummary"),ui.indexOf("async function serviceSheetQueue"))+";return renderSheetSyncSummary")(()=>node);
for(const state of ["pending","blocked"]){
 render({[state]:1,items:[{courseId:"962",courseCode:"GEC121",state,error:"sheet_status_sync_timeout",attempts:5,nextAttemptAt:new Date(Date.now()+360000).toISOString()}]});
 assert.match(node.textContent,/GEC121.*เกินเวลา.*5 ครั้ง/);
 assert.ok(node.textContent.includes(state==="blocked"?"หยุดซิงก์":"ลองอีกครั้ง"));
}
render({verified:136});assert.equal(node.className,"message ok");assert.ok(!node.textContent.includes("962"));
console.log("GR sync and UI tests passed");
