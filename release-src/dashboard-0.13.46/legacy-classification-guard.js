// DL legacy GR 1/2569 only. Preserve overrides and established classifier rules.
const norm = value => String(value || "").normalize("NFKC").replace(/\s+/g," ").trim();
const live = /live\s*record(?:ing)?|record(?:ed)?\s*live|(?:^|[\s_\-–—])(?:rec|record(?:ing)?|zoom|live)(?=$|[\s_\-–—])|สอนสด|ย้อนหลัง/i;
const pre = /(?:วิดีโอ|วีดีโอ|video|vdo)\s*[_:\-]?\s*(?:บันทึก)?\s*การสอน\s*ล่วงหน้า|(?:วิดีโอ|วีดีโอ)\s*ก่อน\s*เรียน|\bvideo\s*on\s*demand\b|\bvod\b|\bpre[\s-]?recorded\b/i;
const plan = /แผน(?:การ)?(?:จัดการเรียนรู้|จัดการเรียนการสอน|เรียนการสอน|การสอน|สอน)|teaching\s*plan|lesson\s*plan|weekly\s*plan|course\s*(?:plan|outline)/i;
const material = /เอกสาร\s*ประกอบ(?:การสอน|การเรียน)?|เอกสาร\s*ประกอบ\s*บทเรียน|teaching\s*materials?|learning\s*materials?|supporting\s*(?:documents?|materials?)/i;
const other = /ข้อมูลเพิ่มเติม|supplementary|ประกอบกิจกรรม|ตอบคำถาม|แบบทดสอบ|quiz|podcast|ai[\s_-]*tutor/i;
export function classifyLegacyActivity(activity, override, original) {
  const result = original(activity, override);
  if (override || result.kind !== "recording") return result;
  const title = norm(activity.title), context = norm(activity.groupContext);
  // Fix only explicit pre-recorded title vs explicit live group. Do not
  // override actual live titles, supplementary/assessment content or generic titles.
  if (!pre.test(title) || live.test(title) || !live.test(context) || other.test(title) || other.test(context)) return result;
  if (!/\/mod\/url\/view\.php/i.test(String(activity.href||""))) return result;
  return {...result,kind:"video",confidence:"high",contextConflict:false,requiresReview:false,recordingFastPath:false,legacyLabelRepair:true,
    evidence:[...(result.evidence||[]),{source:"ชื่อกิจกรรม",value:"ระบุวิดีโอสอนล่วงหน้าชัดเจน แม้ป้ายกลุ่มระบุสอนสด — ตรวจปลายทางและเวลาใหม่",strength:"high"}]};
}
function documentRole(value) {
  const t=norm(value), p=plan.test(t), m=material.test(t);
  return p===m ? null : p ? "plan" : "material";
}
export function legacyTeachingPlanFile(activity, original) {
  // A clearly named item is stronger than the shared visual category.
  // For generic/combined titles, retain existing behaviour and count once.
  const title=norm(activity.title);
  const role=documentRole(title);
  if (role) return role==="plan";
  if (plan.test(title) && material.test(title)) return original(activity);
  const filename=documentRole(activity.resource?.name);
  if (filename) return filename==="plan";
  return original(activity);
}
export function isExplicitLiveTarget(value) {
  if (!value) return false;
  try {
    const u=new URL(value);
    // Use only actual filename/path, not arbitrary surrounding page text.
    const id=u.searchParams.get("id");
    const path=decodeURIComponent(id || u.pathname);
    const name=path.split("/").pop()||"";
    return /live[\s_-]*record(?:ing)?|record(?:ed)?[\s_-]*live|สอนสด|ย้อนหลัง/i.test(name);
  } catch { return false; }
}
