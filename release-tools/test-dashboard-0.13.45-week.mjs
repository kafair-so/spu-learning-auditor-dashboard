import {applyLegacyWeekMapping as apply} from "../build/dashboard-0.13.45/legacy-week-mapping.js";
const fixtures=[
  {
    "course_id": "962",
    "rows": [
      {
        "key": "id:section-0",
        "reason": "ข้อมูลแนะนำรายวิชา — รวมกับครั้งที่ 1",
        "chapter": null,
        "ignored": false,
        "section": "General",
        "outOfRange": false,
        "chosenSession": 1,
        "declaredSession": null
      },
      {
        "key": "id:section-1",
        "reason": "ใช้ลำดับกล่องเป็นครั้งที่ 1",
        "chapter": null,
        "ignored": false,
        "section": "ADDITIONAL RESOURCES",
        "outOfRange": false,
        "chosenSession": 1,
        "declaredSession": null
      },
      {
        "key": "id:section-2",
        "reason": "ใช้ลำดับกล่องเป็นครั้งที่ 2",
        "chapter": null,
        "ignored": false,
        "section": "ADDITIONAL INFO",
        "outOfRange": false,
        "chosenSession": 2,
        "declaredSession": null
      },
      {
        "key": "id:section-3",
        "reason": "ใช้เลขครั้งที่ 1 จากหัวข้อ และรวมกล่องแนะนำรายวิชากับครั้งที่ 1",
        "chapter": null,
        "ignored": false,
        "section": "Week 1",
        "outOfRange": false,
        "chosenSession": 1,
        "declaredSession": 1
      },
      {
        "key": "id:section-4",
        "reason": "ใช้เลขครั้งที่ 2 จากหัวข้อ และรวมกล่องแนะนำรายวิชากับครั้งที่ 1",
        "chapter": null,
        "ignored": false,
        "section": "Week 2",
        "outOfRange": false,
        "chosenSession": 2,
        "declaredSession": 2
      },
      {
        "key": "id:section-5",
        "reason": "ใช้เลขครั้งที่ 3 จากหัวข้อ และรวมกล่องแนะนำรายวิชากับครั้งที่ 1",
        "chapter": null,
        "ignored": false,
        "section": "Week 3",
        "outOfRange": false,
        "chosenSession": 3,
        "declaredSession": 3
      },
      {
        "key": "id:section-6",
        "reason": "ใช้เลขครั้งที่ 4 จากหัวข้อ และรวมกล่องแนะนำรายวิชากับครั้งที่ 1",
        "chapter": null,
        "ignored": false,
        "section": "Week 4",
        "outOfRange": false,
        "chosenSession": 4,
        "declaredSession": 4
      },
      {
        "key": "id:section-7",
        "reason": "ใช้เลขครั้งที่ 5 จากหัวข้อ และรวมกล่องแนะนำรายวิชากับครั้งที่ 1",
        "chapter": null,
        "ignored": false,
        "section": "Week 5",
        "outOfRange": false,
        "chosenSession": 5,
        "declaredSession": 5
      },
      {
        "key": "id:section-8",
        "reason": "ใช้เลขครั้งที่ 6 จากหัวข้อ และรวมกล่องแนะนำรายวิชากับครั้งที่ 1",
        "chapter": null,
        "ignored": false,
        "section": "Week 6",
        "outOfRange": false,
        "chosenSession": 6,
        "declaredSession": 6
      },
      {
        "key": "id:section-9",
        "reason": "ใช้ลำดับกล่องเป็นครั้งที่ 7",
        "chapter": null,
        "ignored": false,
        "section": "UNIT 1 ACTIVITY",
        "outOfRange": false,
        "chosenSession": 7,
        "declaredSession": null
      },
      {
        "key": "id:section-10",
        "reason": "ใช้เลขครั้งที่ 7 จากหัวข้อ และรวมกล่องแนะนำรายวิชากับครั้งที่ 1",
        "chapter": null,
        "ignored": false,
        "section": "Week 7",
        "outOfRange": false,
        "chosenSession": 7,
        "declaredSession": 7
      },
      {
        "key": "id:section-11",
        "reason": "ใช้เลขครั้งที่ 8 จากหัวข้อ และรวมกล่องแนะนำรายวิชากับครั้งที่ 1",
        "chapter": null,
        "ignored": false,
        "section": "Week 8",
        "outOfRange": false,
        "chosenSession": 8,
        "declaredSession": 8
      },
      {
        "key": "id:section-12",
        "reason": "ใช้เลขครั้งที่ 9 จากหัวข้อ และรวมกล่องแนะนำรายวิชากับครั้งที่ 1",
        "chapter": null,
        "ignored": false,
        "section": "Week 9",
        "outOfRange": false,
        "chosenSession": 9,
        "declaredSession": 9
      },
      {
        "key": "id:section-13",
        "reason": "ใช้ลำดับกล่องเป็นครั้งที่ 10",
        "chapter": null,
        "ignored": false,
        "section": "UNIT 2 ACTIVITY",
        "outOfRange": false,
        "chosenSession": 10,
        "declaredSession": null
      },
      {
        "key": "id:section-14",
        "reason": "ใช้เลขครั้งที่ 10 จากหัวข้อ และรวมกล่องแนะนำรายวิชากับครั้งที่ 1",
        "chapter": null,
        "ignored": false,
        "section": "Week 10",
        "outOfRange": false,
        "chosenSession": 10,
        "declaredSession": 10
      },
      {
        "key": "id:section-15",
        "reason": "ใช้เลขครั้งที่ 11 จากหัวข้อ และรวมกล่องแนะนำรายวิชากับครั้งที่ 1",
        "chapter": null,
        "ignored": false,
        "section": "Week 11",
        "outOfRange": false,
        "chosenSession": 11,
        "declaredSession": 11
      },
      {
        "key": "id:section-16",
        "reason": "ใช้เลขครั้งที่ 12 จากหัวข้อ และรวมกล่องแนะนำรายวิชากับครั้งที่ 1",
        "chapter": null,
        "ignored": false,
        "section": "Week 12",
        "outOfRange": false,
        "chosenSession": 12,
        "declaredSession": 12
      },
      {
        "key": "id:section-17",
        "reason": "ใช้เลขครั้งที่ 13 จากหัวข้อ และรวมกล่องแนะนำรายวิชากับครั้งที่ 1",
        "chapter": null,
        "ignored": false,
        "section": "WEEK 13 : UNIT 3 ACTIVITY",
        "outOfRange": false,
        "chosenSession": 13,
        "declaredSession": 13
      },
      {
        "key": "id:section-18",
        "reason": "ใช้เลขครั้งที่ 14 จากหัวข้อ และรวมกล่องแนะนำรายวิชากับครั้งที่ 1",
        "chapter": null,
        "ignored": false,
        "section": "Week 14",
        "outOfRange": false,
        "chosenSession": 14,
        "declaredSession": 14
      },
      {
        "key": "id:section-19",
        "reason": "ใช้เลขครั้งที่ 15 จากหัวข้อ และรวมกล่องแนะนำรายวิชากับครั้งที่ 1",
        "chapter": null,
        "ignored": false,
        "section": "Week 15",
        "outOfRange": false,
        "chosenSession": 15,
        "declaredSession": 15
      },
      {
        "key": "id:section-20",
        "reason": "ใช้เลขครั้งที่ 15 จากหัวข้อ และรวมกล่องแนะนำรายวิชากับครั้งที่ 1",
        "chapter": null,
        "ignored": false,
        "section": "Week 15",
        "outOfRange": false,
        "chosenSession": 15,
        "declaredSession": 15
      }
    ]
  },
  {
    "course_id": "21235",
    "rows": [
      {
        "key": "id:section-0",
        "reason": "ใช้ลำดับกล่องเป็นครั้งที่ 1",
        "chapter": null,
        "ignored": false,
        "section": "สวัสดีผู้เรียนทุกท่าน ยินดีต้อนรับสู่รายวิชาBUS111 การจัดการและการเปลี่ยนผ่านทางธุรกิจ",
        "outOfRange": false,
        "chosenSession": 1,
        "declaredSession": null
      },
      {
        "key": "id:section-1",
        "reason": "ใช้ลำดับกล่องเป็นครั้งที่ 1",
        "chapter": null,
        "ignored": false,
        "section": "แนะนำวิชา BUS111 การจัดการและการเปลี่ยนผ่านทางธุรกิจ",
        "outOfRange": false,
        "chosenSession": 1,
        "declaredSession": null
      },
      {
        "key": "id:section-2",
        "reason": "ใช้ลำดับกล่องเป็นครั้งที่ 2",
        "chapter": null,
        "ignored": false,
        "section": "Week 0 แนะนำเนื้อหารายวิชาและช่องทางการติดต่ออาจารย์",
        "outOfRange": false,
        "chosenSession": 2,
        "declaredSession": 0
      },
      {
        "key": "id:section-3",
        "reason": "ใช้เลขครั้งที่ 1 จากหัวข้อ Section ที่ระบุชัด",
        "chapter": null,
        "ignored": false,
        "section": "Week 1 : Industry Revolution และทักษะการปรับตัวในยุคดิจิทัล",
        "outOfRange": false,
        "chosenSession": 1,
        "declaredSession": 1
      },
      {
        "key": "id:section-4",
        "reason": "ใช้เลขครั้งที่ 2 จากหัวข้อ Section ที่ระบุชัด",
        "chapter": null,
        "ignored": false,
        "section": "WEEK 2 : Thailand 4.0 - Digital transformation for New Normal life",
        "outOfRange": false,
        "chosenSession": 2,
        "declaredSession": 2
      },
      {
        "key": "id:section-5",
        "reason": "ใช้เลขครั้งที่ 3 จากหัวข้อ Section ที่ระบุชัด",
        "chapter": null,
        "ignored": false,
        "section": "WEEK 3 : Digital Economy - ครบเครื่องเรื่องการจัดตั้งธุรกิจ",
        "outOfRange": false,
        "chosenSession": 3,
        "declaredSession": 3
      },
      {
        "key": "id:section-6",
        "reason": "ใช้เลขครั้งที่ 5 จากหัวข้อ Section ที่ระบุชัด",
        "chapter": null,
        "ignored": false,
        "section": "ครั้งที่ 5 WEEK 4 : Digital Transformation - พันธมิตรทางธุรกิจ ความได้เปรียบทางการค้าที่ยั่งยืน",
        "outOfRange": false,
        "chosenSession": 5,
        "declaredSession": 5
      },
      {
        "key": "id:section-7",
        "reason": "ใช้เลขครั้งที่ 6 จากหัวข้อ Section ที่ระบุชัด",
        "chapter": null,
        "ignored": false,
        "section": "ครั้งที่ 6 WEEK5 : Digital Transformation 2 - การหาแหล้งเงินทุนเพื่อธุรกิจยุคดิจิทัล",
        "outOfRange": false,
        "chosenSession": 6,
        "declaredSession": 6
      },
      {
        "key": "id:section-8",
        "reason": "ใช้เลขครั้งที่ 7 จากหัวข้อ Section ที่ระบุชัด",
        "chapter": null,
        "ignored": false,
        "section": "ครั้งที่ 7 WEEK6 : Self-Adaptation - การทำการตลาดยุคดิจิทัล",
        "outOfRange": false,
        "chosenSession": 7,
        "declaredSession": 7
      },
      {
        "key": "id:section-9",
        "reason": "ใช้เลขครั้งที่ 8 จากหัวข้อ Section ที่ระบุชัด",
        "chapter": null,
        "ignored": false,
        "section": "ครั้งที่ 8 WEEK7 : Digital Mindset - การวางแผนทางการเงิน",
        "outOfRange": false,
        "chosenSession": 8,
        "declaredSession": 8
      },
      {
        "key": "id:section-10",
        "reason": "ใช้เลขครั้งที่ 9 จากหัวข้อ Section ที่ระบุชัด",
        "chapter": null,
        "ignored": false,
        "section": "ครั้งที่ 9 WEEK8 : Innovation Mindset - การบริหารการเงินอย่างมืออาชีพ",
        "outOfRange": false,
        "chosenSession": 9,
        "declaredSession": 9
      },
      {
        "key": "id:section-11",
        "reason": "ใช้เลขครั้งที่ 10 จากหัวข้อ Section ที่ระบุชัด",
        "chapter": null,
        "ignored": false,
        "section": "ครั้งที่ 10 WEEK9 : Innovation - การจัดการความเสี่ยงในยุคดิจิทัล",
        "outOfRange": false,
        "chosenSession": 10,
        "declaredSession": 10
      },
      {
        "key": "id:section-12",
        "reason": "ใช้ลำดับกล่องเป็นครั้งที่ 11",
        "chapter": null,
        "ignored": false,
        "section": "ครั้งที 11 WEEK10 : Digital Leadership - การเติบโตของธุรกิจ",
        "outOfRange": false,
        "chosenSession": 11,
        "declaredSession": null
      },
      {
        "key": "id:section-13",
        "reason": "ใช้เลขครั้งที่ 12 จากหัวข้อ Section ที่ระบุชัด",
        "chapter": null,
        "ignored": false,
        "section": "ครั้งที่ 12 WEEK11 : Digital Marketing - Digital Trend and Movement for New Business Era",
        "outOfRange": false,
        "chosenSession": 12,
        "declaredSession": 12
      },
      {
        "key": "id:section-14",
        "reason": "ใช้ลำดับกล่องเป็นครั้งที่ 13",
        "chapter": null,
        "ignored": false,
        "section": "ครั้งที 13 WEEK12 : Digital Marketing 2 - ทรัพย์สินทางปัญญา คุ้มครองความคิด ประดิษฐ์นวัตกรรม",
        "outOfRange": false,
        "chosenSession": 13,
        "declaredSession": null
      },
      {
        "key": "id:section-15",
        "reason": "ใช้เลขครั้งที่ 14 จากหัวข้อ Section ที่ระบุชัด",
        "chapter": null,
        "ignored": false,
        "section": "ครั้งที่ 14 WEEK13 : Change Management - จริยธรรมทางธุรกิจและความรับผิดชอบต่อสังคมเพื่อความยั่งยืน",
        "outOfRange": false,
        "chosenSession": 14,
        "declaredSession": 14
      },
      {
        "key": "id:section-16",
        "reason": "ใช้เลขครั้งที่ 15 จากหัวข้อ Section ที่ระบุชัด",
        "chapter": null,
        "ignored": false,
        "section": "ครั้งที่ 15 WEEK14 : Cyber Security - การพลิกวิกฤติทางธุรกิจ",
        "outOfRange": false,
        "chosenSession": 15,
        "declaredSession": 15
      },
      {
        "key": "id:section-17",
        "reason": "กล่องลำดับที่ 16 เกิน 15 ครั้ง — แสดงหลักฐานแต่ไม่นับคะแนน",
        "chapter": null,
        "ignored": false,
        "section": "ครั้งที่ 16 (WEEK15) ผลกระทบธุรกิจดิจิทัล (Impact of Digital)",
        "outOfRange": true,
        "chosenSession": null,
        "declaredSession": 16
      }
    ]
  }
];
const expected={"962":[0,0,0,1,2,3,4,5,6,0,7,8,9,0,10,11,12,13,14,15,15],"21235":[1,1,1,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]};
const checks=(()=>{
let checks=0;
const ok=(v,m)=>{if(!v)throw Error(m);checks++};
const make=rows=>({expectedSessions:15,mappingRows:JSON.parse(JSON.stringify(rows)),mapping:new Map(),reviewRequired:true,safetyIssues:["old anomaly"],outOfRangeSections:rows.filter(r=>r.outOfRange).map(r=>r.key)});
for(const f of fixtures){
  const t=make(f.rows);ok(apply(t),"recognize "+f.course_id);
  for(let i=0;i<f.rows.length;i++){
    const chosen=expected[f.course_id][i],r=t.mappingRows[i];
    ok((r.chosenSession||0)===chosen && (t.mapping.get(r.key)||0)===chosen,"exact session "+f.course_id+" "+i);
    ok(t.outOfRangeSections.includes(r.key)===(chosen===0),"exclude only approved extras "+f.course_id+" "+i);
  }
  ok(!t.reviewRequired&&t.safetyIssues.length===0,"resolved topology");
  ok(new Set(t.mapping.values()).size===15,"all 15 sessions");
}
const bus=fixtures.find(f=>f.course_id==="21235").rows,gec=fixtures.find(f=>f.course_id==="962").rows;
let t=make(bus);t.manualConfirmation={confirmedAt:"2026-12-11"};ok(!apply(t),"manual override wins");
t=make(bus.filter(r=>!r.section.includes("WEEK 4")));ok(!apply(t),"missing week rejected");
t=make(bus);t.mappingRows.reverse();ok(!apply(t),"reversed sequence rejected");
t=make(bus);t.mappingRows[6].section="ครั้งที่ 9 WEEK 4";ok(!apply(t),"inconsistent offset rejected");
t=make(gec);t.mappingRows[2].section="Unnumbered actual lesson";ok(!apply(t),"unknown teaching section not excluded");
t=make(gec);t.mappingRows.push({key:"id:new",section:"Week 16"});ok(!apply(t),"out of range not silently cleared");
t=make(gec);t.mappingRows[2].key=t.mappingRows[1].key;ok(!apply(t),"ambiguous section IDs");
t=make(gec);t.expectedSessions=14;ok(!apply(t),"other rubric unchanged");
t=make(Array.from({length:15},(_,i)=>({key:"w"+i,section:"Week "+(i+1)})));ok(!apply(t),"ordinary course unchanged");
return checks;
})();
console.log(checks+" Week mapping assertions passed (actual BUS111/GEC121 saved topology fixtures)");
