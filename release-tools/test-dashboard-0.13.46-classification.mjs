import assert from "node:assert/strict";
import {classifyActivityWithEvidence,isTeachingPlanFile} from "../build/dashboard-0.13.46/classifier.js";
import {classifyLegacyActivity,legacyTeachingPlanFile,isExplicitLiveTarget} from "../build/dashboard-0.13.46/legacy-classification-guard.js";
import {readFileSync} from "node:fs";
const checks=[];
const eq=(a,b,label)=>{assert.equal(a,b,label);checks.push(label);};
const cls=(a,override)=>classifyLegacyActivity(a,override,classifyActivityWithEvidence);
const ctx="v วิดีโอการสอนสด (1).png";
const a={href:"https://dlearning.spu.ac.th/mod/url/view.php?id=3069556",title:"วิดีโอบันทึกการสอนล่วงหน้า : สาธิตการวาดสีน้ำ1.1 URL",groupContext:ctx};
for(let i=1;i<=5;i++){
 const item={...a,href:a.href.replace("3069556",String(3069555+i)),title:a.title.replace("1.1","1."+i)};
 eq(cls(item).kind,"video","DES112 session 1 clip "+i);
 eq(Boolean(cls(item).recordingFastPath),false,"must inspect "+i);
}
eq(cls({...a,title:"Live Record_DES112_sec.001_ep.1 : Introduction URL",groupContext:"วิดีโอการสอนล่วงหน้า (1).png"}).kind,"recording","true Live Record");
eq(cls({...a,title:"วิดีโอบันทึกการสอนล่วงหน้า Live Record URL"}).kind,"recording","explicit live title wins");
eq(cls(a,"recording").kind,"recording","reviewer override preserved");
eq(cls(a,"pre_recorded").kind,"video","reviewer video override preserved");
for(const title of ["แนะนำบทเรียน URL","Podcast URL","AI Tutor URL","Pre-test URL","Post-test URL","เอกสารประกอบการสอน URL","วิดีโอประกอบกิจกรรม URL"]){
 const item={...a,title};eq(cls(item).kind,classifyActivityWithEvidence(item).kind,"unchanged other "+title);
}
const doc=(title,groupContext="แผนการสอน.png",name="")=>({title,groupContext,href:"https://dlearning.spu.ac.th/mod/resource/view.php?id=3069753",kind:"file",resource:{name,isPdf:true}});
const docs=[doc("แผนการสอน ครั้งที่ 10 File"),doc("เอกสารประกอบการสอนครั้งที่ 10 File"),doc("เอกสารประกอบการสอน COLLAGE File")];
eq(docs.filter(d=>legacyTeachingPlanFile(d,isTeachingPlanFile)).length,1,"DES112 exactly one plan");
eq(docs.filter(d=>!legacyTeachingPlanFile(d,isTeachingPlanFile)).length,2,"DES112 exactly two materials");
eq(legacyTeachingPlanFile(doc("แผนการสอน ครั้งที่ 10","เอกสารประกอบการสอน.png"),isTeachingPlanFile),true,"plan under materials");
eq(legacyTeachingPlanFile(doc("เอกสารประกอบการสอน","แผนการสอน.png"),isTeachingPlanFile),false,"material under plan");
eq(legacyTeachingPlanFile(doc("Week 10 File"),isTeachingPlanFile),isTeachingPlanFile(doc("Week 10 File")),"generic title retains banner");
eq(legacyTeachingPlanFile(doc("Week 10 File","แผนการสอน.png","เอกสารประกอบการสอน.pdf"),isTeachingPlanFile),false,"clear resolved filename");
eq(legacyTeachingPlanFile(doc("แผนการสอนและเอกสารประกอบการสอน"),isTeachingPlanFile),isTeachingPlanFile(doc("แผนการสอนและเอกสารประกอบการสอน")),"combined remains existing rule");
eq(isExplicitLiveTarget("https://example.sharepoint.com/stream.aspx?id=%2FDocuments%2FLIVE%20RECORD_DES120_SEC002_102_EP10.mp4"),true,"actual live target");
eq(isExplicitLiveTarget("https://share.vidyard.com/watch/SvJ2YoWXFCEFdzRMqmroC6?"),false,"Vidyard opaque target");
eq(isExplicitLiveTarget("https://drive.google.com/file/d/abc/view"),false,"opaque Drive target");
const bg=readFileSync("build/dashboard-0.13.46/background.js","utf8");
eq(bg.includes("legacyEvidenceRetry ? classifyLegacyActivity"),true,"scope guard wired");
eq(bg.includes("report.legacyQuizScope === true"),true,"review recompute scope");
eq(bg.includes("isExplicitLiveTarget(activity.externalUrl)"),true,"resolved live exclusion before timing");
console.log("PASS: "+checks.length+" targeted assertions");
