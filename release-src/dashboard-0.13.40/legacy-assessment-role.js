// DL GR 1/2569 only: explicit assessment role, independent from score weights.
export function assessmentRole(value=""){
  const text=String(value).normalize("NFKC").replace(/[\u200b-\u200d\ufeff]/g,"").toLowerCase();
  const pre=/(?:\bpre[\s_–—-]*(?:tests?|quizzes|quiz|assessments?|evaluations?|exercises?|learning[\s_–—-]*(?:tests?|quiz|assessment)|lesson[\s_–—-]*(?:tests?|quiz|assessment))\b|(?:แบบ\s*)?(?:ทดสอบ|ฝึกหัด|ประเมิน(?:ผล)?|วัด(?:ผล|ความรู้)|วัดผลสัมฤทธิ์|เช็กความรู้|ตรวจสอบความรู้|ข้อสอบ|คำถาม|กิจกรรม)\s*ก่อน\s*(?:การ\s*)?(?:เรียน|บทเรียน|เข้าเรียน))/i.test(text);
  const post=/(?:\bpost[\s_–—-]*(?:tests?|quizzes|quiz|assessments?|evaluations?|exercises?|learning[\s_–—-]*(?:tests?|quiz|assessment)|lesson[\s_–—-]*(?:tests?|quiz|assessment))\b|(?:แบบ\s*)?(?:ทดสอบ|ฝึกหัด|ประเมิน(?:ผล)?|วัด(?:ผล|ความรู้)|วัดผลสัมฤทธิ์|เช็กความรู้|ตรวจสอบความรู้|ข้อสอบ|คำถาม|กิจกรรม)\s*หลัง\s*(?:การ\s*)?(?:เรียน|บทเรียน|จบบทเรียน))/i.test(text);
  const end=/(?:กิจกรรม|แบบ\s*(?:ทดสอบ|ฝึกหัด))\s*ท้าย\s*บท|\b(?:assignment|homework|end[\s-]*of[\s-]*(?:session|chapter)[\s-]*activity)\b/i.test(text);
  const priorAssignmentAlias=!pre&&!post&&/กิจกรรมประจำ\s*(?:สัปดาห์|บท)|after[ -]?class\s*activity|\bwork\s*sheet\b/i.test(text);
  return [pre&&"pre_quiz",post&&"post_quiz",(end||priorAssignmentAlias)&&"assignment"].filter(Boolean);
}
export function resolveLegacyQuizRole({title="",groupContext="",groupContextSource="",kind=""}={}){
  const own=assessmentRole(title), context=assessmentRole(groupContext);
  const local=!groupContextSource||/^(?:local_label|own_visual|adjacent_label|visual_label|visual_assessment_label|paired_assessment_label|ocr_visual_label)$/.test(groupContextSource);
  if(own.length>1 || (!own.length&&local&&context.length>1))return {role:"",conflict:true,roles:[...new Set([...own,...context])]};
  if(own.length===1&&local&&context.length===1&&own[0]!==context[0])return {role:"",conflict:true,roles:[own[0],context[0]]};
  // An explicit end-of-chapter name is never inferred to be a Post-test.
  if(own.length===1)return {role:own[0],conflict:false,roles:own};
  if(local&&context.length===1)return {role:context[0],conflict:false,roles:context};
  if(["pre_quiz","post_quiz","assignment"].includes(kind))return {role:kind,conflict:false,roles:[kind]};
  return {role:"",conflict:false,roles:[]};
}
