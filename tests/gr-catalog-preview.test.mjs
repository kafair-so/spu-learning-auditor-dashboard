import assert from "node:assert/strict";
import fs from "node:fs";
const s=fs.readFileSync(process.argv[2]||"supabase/functions/api/index.ts","utf8");
const active=Array.from({length:10},(_,i)=>({course_id:String(i+1),course_code:"A"+i,course_title:"A"+i,catalog_version:"old"}));
let rows=active.slice(0,9).map(c=>({group:"GR",courseCode:c.course_code,courseName:c.course_title,courseLink:"https://dlearning.spu.ac.th/course/view.php?id="+c.course_id,credits:3}));
let mode="manual",writes=0;
const db={from(){const query={select(){return query},neq(){return query},eq(){return query},in(){return {data:[]}},count:10,limit(){return {data:active}}};return query},rpc(name,params){assert.equal(name,"apply_gr_catalog_preview");assert.deepEqual(params.p_removed,["10"]);writes++;return {}}}
const sync=Function("db","fetchCurrentGrCatalog","fetch","rememberGrCatalog",`
const GR_PUBLIC_CATALOG_URL="gid=131857057";
${s.slice(s.indexOf('function parseCsv('),s.indexOf('function isSoloSpecialInstructorCourse'))}
${s.slice(s.indexOf('function catalogIdentity('),s.indexOf('async function publicResults('))}
return syncCatalog`)(db,async()=>rows,async()=>({ok:mode!=="manual",text:async()=>"รหัสวิชา,link\\n".replace("\\n","\n")+rows.map(r=>"A,"+r.courseLink).join("\n")+(mode==="conflict"?"\nA,https://dlearning.spu.ac.th/course/view.php?id=10":"")}),async()=>{});
for(mode of ["manual","conflict","verified"]){
if(mode==="verified"){
 const result=await sync();assert.equal(result.retiredCount,1);assert.ok(result.version);
}else{
 await assert.rejects(sync({mode:"auto",checked:true}),/verify_gr_sheet/);
}
const p=await sync({mode:"preview"});assert.equal(p.second,mode);assert.equal(p.removed.length,1);
await assert.rejects(sync({mode:"apply",token:"old"}),/catalog_changed/);
if(mode!=="verified")await assert.rejects(sync({mode:"apply",token:p.token,checked:mode==="conflict"}),/verify_gr_sheet/);
if(mode==="verified")await sync({mode:"apply",token:p.token});
}
assert.equal(writes,2);rows=rows.slice(0,6);await assert.rejects(sync({mode:"preview"}),/catalog_shrink/);console.log("PASS preview, conflicts, stale confirmation, apply and mass removal guard");
