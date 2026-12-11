// GR 1/2569: apply only to a complete, coherent, explicit Week sequence.
// Never infer sessions from the physical ordinal or from activity titles.
// Existing manually confirmed mappings and all other layouts keep their rules.
const normal=value=>String(value||"").normalize("NFC").replace(/[０-９]/g,d=>String(d.charCodeAt(0)-0xFF10)).replace(/\s+/g," ").trim();
function weekNumber(title){
  const text=normal(title);
  // Accept a Week marker at the start or immediately after the Thai
  // physical ordinal (including the common missing tone mark in ครั้งที).
  const match=text.match(/^(?:(?:ครั้ง(?:ที่|ที)?)\s*\d+\s*[:.\-–—]?\s*\(?\s*)?week\s*0*(\d+)(?!\d)(?=$|[\s:.)_\-–—])/i);
  return match?Number(match[1]):null;
}
function physicalNumber(title){
  const match=normal(title).match(/^ครั้ง(?:ที่|ที)?\s*(\d+)(?!\d)/);
  return match?Number(match[1]):null;
}
const introductory=title=>/^(?:สวัสดีผู้เรียน|ยินดีต้อนรับ(?:สู่)?|(?:ส่วน)?แนะ(?:นำ|นํา)(?:การเรียน)?(?:รายวิชา|วิชา)|course\s*(?:introduction|overview)|general$)/i.test(normal(title));
const auxiliary=title=>/^(?:general|additional\s+(?:resources?|info(?:rmation)?)|unit\s+\d+\s+activit(?:y|ies))\s*[:\-–—]?\s*$/i.test(normal(title));

export function applyLegacyWeekMapping(topology){
  if(topology?.manualConfirmation||topology?.expectedSessions!==15||!Array.isArray(topology.mappingRows))return false;
  const rows=topology.mappingRows,parsed=rows.map(row=>({row,week:weekNumber(row.section),physical:physicalNumber(row.section)}));
  if(!rows.length||rows.some(r=>!r.key)||new Set(rows.map(r=>r.key)).size!==rows.length)return false;
  const numbered=parsed.filter(x=>x.week!==null);
  if(!numbered.length||numbered.some(x=>x.week<0||x.week>15))return false;
  if(!Array.from({length:15},(_,i)=>i+1).every(n=>numbered.some(x=>x.week===n)))return false;
  if(numbered.some((x,i)=>i>0&&x.week<numbered[i-1].week))return false;
  const others=parsed.filter(x=>x.week===null);
  const first=parsed.findIndex(x=>x.week!==null);
  const hasZero=numbered.some(x=>x.week===0);
  const dual=numbered.filter(x=>x.physical!==null);
  // Layout A: Week 0 + Week 1..15; repeated ordinal = Week+1.
  // Introductory sections are allowed ONLY before the teaching sequence.
  const introLayout=hasZero&&dual.length>=2&&dual.every(x=>x.physical===x.week+1)
    &&others.every(x=>parsed.indexOf(x)<first&&introductory(x.row.section));
  // Layout B: Week 1..15 with named supplemental boxes. Recognise only
  // corroborated, explicit supplemental labels; never drop unknown lessons.
  const supplementalLayout=!hasZero&&!dual.length&&others.length>0
    &&others.every(x=>auxiliary(x.row.section))
    &&others.some(x=>/^additional\s+/i.test(normal(x.row.section)))
    &&others.some(x=>/^unit\s+\d+\s+activit/i.test(normal(x.row.section)));
  if(!introLayout&&!supplementalLayout)return false;
  const mode=introLayout?"legacy_explicit_week_intro":"legacy_explicit_week_only";
  const mapping=new Map(),excluded=[],diagnostics=[];
  for(const x of parsed){
    const chosen=x.week===null?(introLayout?1:null):Math.max(1,x.week);
    const ignored=chosen===null;
    const reason=ignored?"กล่องข้อมูลเสริมที่ไม่ระบุ Week — ไม่นับคะแนนตามโครงสร้างรายวิชา":
      x.week===0||x.week===null?"ส่วนแนะนำรายวิชา — รวมกับครั้งที่ 1":
      "ยึดเลข Week "+x.week+" จากหัวข้อ Section";
    if(ignored)excluded.push(x.row.key);else mapping.set(x.row.key,chosen);
    Object.assign(x.row,{chosenSession:chosen,ignored,outOfRange:false,reason,explicitWeek:x.week});
    diagnostics.push({section:x.row.section,reason,excluded:ignored});
  }
  Object.assign(topology,{mapping,outOfRangeSections:excluded,mode,confidence:"high",diagnostics,
    mappedSectionCount:mapping.size,safetyIssues:[],reviewRequired:false,weekPolicyExcludedKeys:excluded});
  return true;
}
