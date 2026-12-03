import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import "../build/dashboard-0.13.40/instructor-name.js";
import "../build/dashboard-0.13.40/gr-instructor-context.js";
import {buildDashboardRecord} from "../build/dashboard-0.13.40/dashboard-export.js";

const context={};vm.createContext(context);
vm.runInContext(fs.readFileSync(new URL("../build/dashboard-0.13.40/vendor/pico.js",import.meta.url),"utf8"),context);
vm.runInContext(fs.readFileSync(new URL("../build/dashboard-0.13.40/instructor-face.js",import.meta.url),"utf8"),context);
const model=new Int8Array(Buffer.from(fs.readFileSync(new URL("../build/dashboard-0.13.40/vendor/facefinder.b64",import.meta.url),"utf8"),"base64"));
const classifier=context.pico.unpack_cascade(model);
const blank={pixels:new Uint8Array(120*120).fill(255),nrows:120,ncols:120,ldim:120};
assert.equal(context.SpuInstructorFace.detectPixels(blank,classifier).length,0);
const region={section:"section-0",title:"ครั้งที่ 1 INTRODUCTION",text:"อาจารย์ผู้สอนและดูแลรายวิชา\nอ.วีรภัทร สุธีรางกูร\nLine ID: teacher-contact\nE-mail: teacher@example.edu\nโทร. 080 000 0000\nนักศึกษาสอบถามในเวลาติดต่อได้",images:[{candidate:true,label:"",face:true,faceSource:"local_pico_face_presence"}]};
const evaluate=globalThis.SpuGrInstructorContext.evaluate;
const evidence=evaluate([region],"นายวีรภัทร สุธีรางกูร");
assert(evidence.names.some(name=>name.includes("วีรภัทร")));
assert(evidence.contactChannels.includes("อีเมล")&&evidence.contactChannels.includes("LINE")&&evidence.contactChannels.includes("โทรศัพท์"));
assert.equal(evidence.reviewStatus,"evidence_found");
assert.equal(evidence.provenance.photos[0].faceSource,"local_pico_face_presence");
assert.equal(evaluate([{...region,images:[{candidate:true,label:"Student portrait",face:true}]}]).hasInstructorPhoto,false);
assert.equal(evaluate([{...region,images:[{candidate:true,label:"Logo",face:true}]}]).hasInstructorPhoto,false);
assert.equal(evaluate([{...region,images:[{candidate:true,label:"",face:false}]}]).reviewStatus,"uncertain_evidence");
assert.equal(evaluate([{...region,text:"รายชื่อนักศึกษา\nสมชาย ใจดี\nLine ID: contact",images:[{candidate:true,face:true,label:""}]}]).hasInstructorPhoto,false);
const result=buildDashboardRecord({
 courseType:"GR",gnTrack:"theory",legacyQuizScope:true,courseUrl:"https://dlearning.spu.ac.th/course/view.php?id=21519",
 instructorEvidence:{...evidence,imageRegions:[{location:region.title,sourceUrl:"https://dlearning.spu.ac.th/pluginfile.php/123/portrait.png",facePresent:true}]},
 weeks:[{section:"ครั้งที่ 1",checklist:[]}],activities:[]
});
assert.equal(result.evidenceSnapshot.instructorSummary.names.length>0,true);
assert.equal(result.evidenceSnapshot.activities[0].kind,"url");
assert.equal(result.evidenceSnapshot.activities[0].auditSession,1);
assert.equal(result.evidenceSnapshot.activities[0].countingEligible,false);
if(process.argv[2]){
 const image=JSON.parse(fs.readFileSync(process.argv[2],"utf8"));
 image.pixels=new Uint8Array(fs.readFileSync(process.argv[3]));
 const faces=context.SpuInstructorFace.detectPixels(image,classifier);
 assert.equal(faces.length,1);
 console.log("User-provided IAI239 screenshot: one face detected by the packaged local model.");
}
console.log("Instructor regression checks passed: Thai name, contact aliases, student mention, excluded roles, absent face, exported image evidence.");
