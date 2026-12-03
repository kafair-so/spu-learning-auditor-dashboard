// Read-only Google Drive inventory. Folder is a container, not an eligible file.
// No auth token collection, downloads, or writes; only signed-in visible list metadata.
export function driveFolderId(url){
  return String(url||"").match(/^https:\/\/drive\.google\.com\/(?:drive\/(?:u\/\d+\/)?)?folders\/([\w-]+)\/?(?:[?#]|$)/i)?.[1]||"";
}
export function driveFileId(url){
  const s=String(url||"");
  return s.match(/^https:\/\/(?:drive|docs)\.google\.com\/(?:file|document|presentation|spreadsheets)\/d\/([\w-]+)(?:[/?#]|$)/i)?.[1]||
    s.match(/^https:\/\/drive\.google\.com\/open\?(?:[^#]*&)?id=([\w-]+)(?:[&#]|$)/i)?.[1]||"";
}
const docExt=/\.(?:pdf|docx?|pptx?|xlsx?|odt|odp|ods|rtf|txt|csv)$/i;
const videoExt=/\.(?:mp4|m4v|mov|webm|avi|mkv|wmv|mpg|mpeg|3gp)$/i;
const audioExt=/\.(?:mp3|wav|m4a|aac|ogg|opus|flac|wma)$/i;
const plan=/แผน(?:การ)?(?:จัดการเรียนการ)?สอน|แผนการจัดการเรียนการสอน|lesson[\s_-]*plan|teaching[\s_-]*plan/i;
const doc=/เอกสาร(?:ประกอบ|การสอน)|สไลด์|teaching[\s_-]*materials?|lecture[\s_-]*(?:notes|slides)|learning[\s_-]*materials?/i;
const video=/วิดีโอ|วีดีโอ|คลิปวิดีโอ|\bvideo\b|\bvdo\b|\bvod\b|pre[\s_-]*recorded/i;
const podcast=/podcast|พอดแคส|พอดคาส|คลิปเสียง|audio[\s_-]*overview/i;
const live=/live[\s_-]*(?:record(?:ing)?|class|session)|zoom[\s_-]*(?:meeting|record(?:ing)?)|recorded[\s_-]*live|สอนสด|พบ(?:ผู้เรียน|นักศึกษา)|ย้อนหลัง/i;
const ambiguousRecord=/(?:^|[\s_.-])(?:rec|record|recording|zoom)(?:$|[\s_.-])/i;
const excluded=/แบบ\s*(?:ทดสอบ|ฝึกหัด|ประเมิน)\s*(?:ก่อนเรียน|หลังเรียน|ท้ายบท)|\b(?:pre|post)[\s_-]*(?:test|quiz)\b|\b(?:assignment|homework)\b|กิจกรรมท้ายบท|ข้อมูลเพิ่มเติม|supplementary/i;
export function folderIntent(item={}){
  if(["assignment","pre_quiz","post_quiz","quiz_conflict","ai_tutor","supplementary","activity_video"].includes(item.kind))return [];
  const t=String(item.title||"")+" "+String(item.groupContext||"");
  if(live.test(t)||excluded.test(t))return [];
  if(item.kind==="recording"&&!video.test(t))return [];
  const roles=[];
  if(plan.test(t))roles.push("plan");
  if(doc.test(t)||["file","file_link","folder"].includes(item.kind)&&!roles.includes("plan"))roles.push("materials");
  if(video.test(t)||["video","video_candidate"].includes(item.kind))roles.push("video");
  if(podcast.test(t)||item.kind==="podcast")roles.push("podcast");
  return [...new Set(roles)];
}
export function rowType(row={}){
  const m=String(row.mime||"").toLowerCase(),n=String(row.name||"");
  if(m==="application/vnd.google-apps.folder")return "folder";
  if(m==="application/vnd.google-apps.shortcut")return "shortcut";
  if(/^video\//.test(m))return "video";
  if(/^audio\//.test(m))return "audio";
  if(m==="application/pdf"||/^(?:application\/(?:msword|rtf|vnd\.google-apps\.(?:document|presentation|spreadsheet)$|vnd\.openxmlformats-officedocument\.|vnd\.ms-(?:powerpoint|excel))|text\/(?:plain|csv)$)/i.test(m))return "document";
  if(m&&m!=="application/octet-stream")return "other";
  return videoExt.test(n)?"video":audioExt.test(n)?"audio":docExt.test(n)?"document":"unknown";
}
export function explicitSession(row={},numberedNames=true){
  const names=[...(row.path||[]),String(row.name||"")], matches=[];
  for(const name of names){
    const s=String(name).normalize("NFKC");
    const explicit=[...s.matchAll(/(?:\b(?:week|session|lecture)\s*|ครั้งที่\s*|สัปดาห์ที่\s*|สัปดาห์\s*)(1[0-5]|0?[1-9])(?!\d)/gi)];
    for(const m of explicit)matches.push(Number(m[1]));
    // A child numbered 10.1 or COURSECODE 10.1 supplies a session hint
    // only when it has the explicit episode-number format, not a date.
    const numbered=s.match(/^(?:[A-Z]{2,8}\d{3,8}[\s_-]+)?(1[0-5]|[1-9])[._-]\d{1,3}(?!\d|[._-]\d)(?:[.\s_-]|$)/i);
    if(numberedNames&&numbered)matches.push(Number(numbered[1]));
  }
  const unique=[...new Set(matches)];
  return unique.length===1?unique[0]:unique.length>1?-1:null;
}
export function classifyFolderRow(row,parentRoles){
  const type=rowType(row), name=String(row.name||""), path=(row.path||[]).join(" ");
  const t=name+" "+path;
  if(type==="folder"||type==="shortcut"||type==="unknown")return {kind:"unknown",pending:parentRoles};
  if(type==="other")return {kind:"excluded",pending:[]};
  if(excluded.test(t))return {kind:"excluded",pending:[]};
  if(type==="document"){
    if(plan.test(t)||parentRoles.includes("plan")&&!parentRoles.includes("materials")&&!doc.test(t))return {kind:"file",role:"plan",pending:[]};
    if(doc.test(t)||parentRoles.includes("materials"))return {kind:"file",role:"materials",pending:[]};
    return {kind:"unknown",pending:["materials"]};
  }
  if(type==="audio"){
    if(podcast.test(t)||parentRoles.includes("podcast"))return {kind:"podcast",role:"podcast",pending:[]};
    return {kind:"unknown",pending:["podcast"]};
  }
  if(live.test(t))return {kind:"recording",role:"recording",pending:[]};
  if(podcast.test(t)&&!video.test(t))return {kind:"excluded",pending:[]}; // video-form Podcast is not an audio clip
  if(ambiguousRecord.test(name))return {kind:"video_candidate",role:"video",pending:["video"]};
  if(video.test(t)||parentRoles.includes("video"))return {kind:"video",role:"video",pending:[]};
  return {kind:"video_candidate",role:"video",pending:["video"]};
}
export function leadingSession(name=""){
  const match=String(name).normalize("NFKC").match(/^(?:[A-Z]{2,8}\d{3,8}[\s_-]+)?(0?[1-9]|1[0-5])(?:\.\d{1,2}(?=[\s_.-]|$))?(?=[\s_-]|\.[a-z]|$)/i);
  return match ? Number(match[1]) : null;
}

const courseCodes=text=>[...new Set((String(text).toUpperCase().match(/\b[A-Z]{2,8}\d{3,8}\b/g)||[]))];
const normalizedTitle=text=>String(text||"").normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu," ").trim();

export function scopeFolderRows(inventory, course){
  if(!course?.code)return {inventory,decisions:[],multipleCourses:false};
  const code=course.code.toUpperCase();
  const title=normalizedTitle(course.title);
  const codesFor=value=>{
    const codes=courseCodes(value);
    if(title.length>=8&&(" "+normalizedTitle(value)+" ").includes(" "+title+" "))codes.push(code);
    return [...new Set(codes)];
  };
  const rows=inventory.rows||[], groups=new Map();
  for(const row of rows){
    const group=row.pathIds?.at(-1)||row.path?.join(" / ");
    if(!group)continue;
    if(!groups.has(group))groups.set(group,new Set());
    for(const v of [...(row.path||[]),row.name].flatMap(codesFor))groups.get(group).add(v);
  }
  const rootCodes=codesFor(course.folderTitle);
  const allCodes=new Set([...rootCodes,...rows.flatMap(row=>[...(row.path||[]),row.name].flatMap(codesFor))]);
  const decisions=[], accepted=[];
  for(const row of rows){
    const group=row.pathIds?.at(-1)||row.path?.join(" / ");
    const direct=[...new Set([...rootCodes,...[...(row.path||[]),row.name].flatMap(codesFor)])];
    const siblings=[...(groups.get(group)||[])];
    const codes=direct.length?direct:siblings;
    const branchComplete=inventory.complete;
    const mixed=siblings.length>1||direct.length>1;
    const reason=mixed?"course_conflict":codes.length===1&&codes[0]!==code?"other_course":direct.includes(code)?"course_match":siblings.includes(code)&&branchComplete?"course_inherited":!group&&!allCodes.size&&!course.requireExplicit?"lms_course_context":"course_unknown";
    const decision={fileId:row.id,path:[...(row.path||[]),row.name].join(" / "),reason,codes};
    decisions.push(decision);
    if(["course_match","course_inherited","lms_course_context"].includes(reason))accepted.push({...row,courseReason:reason});
  }
  return {inventory:{...inventory,rows:accepted},decisions,multipleCourses:allCodes.size>1||[...allCodes].some(v=>v!==code)};
}
export function expandFolderRows(parent,inventory,sharedSessions=[],options={}){
  const roles=parent.folderRoles||folderIntent(parent),pending=new Set(inventory.complete?[]:roles),items=[];
  const expected=Number(parent.auditSession||0),shared=new Set(sharedSessions).size>1;
  for(const row of inventory.rows||[]){
    const c=classifyFolderRow(row,roles);
    if(c.kind==="excluded")continue;
    const explicit=explicitSession(row,false);
    const number=shared&&rowType(row)!=="document"?leadingSession(row.name):null;
    const declared=explicit!==null ? (shared&&number!==null&&number!==explicit?-1:explicit) : shared ? (options.useLeading ? number : options.explicitOnly ? null : explicitSession(row,true)) : null;
    if(shared&&declared!==expected){
      if(declared===null||declared===-1)for(const x of c.pending.length?c.pending:[c.role].filter(Boolean))pending.add(x);
      continue;
    }
    if(!shared&&declared!==null&&declared!==expected){
      for(const x of c.pending.length?c.pending:[c.role].filter(Boolean))pending.add(x);
      continue;
    }
    for(const x of c.pending)pending.add(x);
    if(c.kind==="unknown"||!row.id||!/^[\w-]+$/.test(row.id)){if(c.role)pending.add(c.role);continue;}
    const href=String(row.href||"");
    const url=driveFileId(href)===row.id?href:"https://drive.google.com/file/d/"+row.id+"/view";
    const fileType=rowType(row),isPdf=fileType==="document"&&(String(row.mime||"").toLowerCase()==="application/pdf"||!row.mime&&/\.pdf$/i.test(row.name));
    const groupContext=c.role==="plan"?"แผนการสอน":c.role==="materials"?"เอกสารประกอบการสอน":c.role==="video"?"วิดีโอบันทึกการสอนล่วงหน้า":c.role==="podcast"?"Podcast":"Live Record";
    items.push({section:parent.section,sectionId:parent.sectionId,sectionIndex:parent.sectionIndex,auditSession:expected,title:row.name,text:row.name,groupContext,groupContextSource:"folder_inventory",kind:c.kind,href:url,externalUrl:url,linkStatus:c.kind==="recording"?"skipped_recording":"external",folderSource:parent.externalUrl,folderRootId:driveFolderId(parent.externalUrl),folderFileId:row.id,folderPath:(row.path||[]).join(" / "),folderRole:c.role,folderCourseReason:row.courseReason,folderSessionReason:explicit!==null?"explicit_session":shared?"shared_numbering":"lms_session",folderMime:row.mime||"",isPdf,fileVerification:c.kind==="file"?(isPdf?"pdf":"not_pdf"):undefined,resource:c.kind==="file"?{target:url,name:row.name,isPdf,fileVerification:isPdf?"pdf":"not_pdf",sourceType:"drive-folder-inventory"}:undefined,classification:{kind:c.kind,confidence:c.kind==="video_candidate"?"tentative":"verified",requiresReview:c.kind==="video_candidate",evidence:[{source:"Google Drive folder",value:"Structured file metadata and course placement"}]},countingEligible:c.kind!=="recording",accessNote:"พบไฟล์ภายใน Google Drive Folder"});
  }
  return {items,pending:[...pending]};
}
export function deduplicateFolderEvidence(items){
  const groups=new Map();
  const mappedFiles=new Set(items.filter(item=>item.folderFileId&&["shared_numbering","explicit_session"].includes(item.folderSessionReason)).map(item=>item.folderFileId));
  for(const item of items){
    const id=item.folderFileId||driveFileId(item.externalUrl||item.href);
    if(!id||!item.auditSession||!["video","video_candidate","podcast","file","file_link"].includes(item.kind))continue;
    const role=item.kind==="file"||item.kind==="file_link"?"document":item.kind==="podcast"?"podcast":"video";
    const mapped=mappedFiles.has(id);
    const key=(mapped?"mapped":item.auditSession)+":"+id+":"+role;
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push(item);
  }
  for(const rows of groups.values()){
    if(rows.length<2||!rows.some(r=>r.folderFileId))continue;
    const eligible=rows.filter(r=>!r.reviewExcluded&&!r.titleAlternativeOf&&(r.countingEligible!==false||r.duplicateOf||r.folderDuplicateOf));
    if(!eligible.length)continue;
    // Respect previous exclusions. Prefer known-duration and reviewer-confirmed evidence.
    const rank=r=>(r.folderFileId&&mappedFiles.has(r.folderFileId)?1000:0)+(r.reviewerDurationConfirmed?100:0)+(Number(r.durationSeconds)>0?20:0)+(r.kind==="video_candidate"?0:5)+(r.folderFileId?0:1);
    const keep=[...eligible].sort((a,b)=>rank(b)-rank(a))[0];
    keep.countingEligible=true;delete keep.duplicateOf;delete keep.folderDuplicateOf;
    for(const row of eligible)if(row!==keep){row.countingEligible=false;row.folderDuplicateOf=keep.href;if(!String(row.accessNote||"").includes("ไม่นับซ้ำ: ไฟล์ Drive เดียวกัน"))row.accessNote=(row.accessNote||"")+" · ไม่นับซ้ำ: ไฟล์ Drive เดียวกัน";}
  }
}
// Self-contained for chrome.scripting.executeScript; does not reference module scope.
export function readDriveInventoryPage(action="observe"){
  const clean=v=>String(v||"").replace(/\s+/g," ").trim();
  const visible=e=>!!(e?.getClientRects().length&&getComputedStyle(e).visibility!=="hidden"&&getComputedStyle(e).display!=="none");
  const excluded="nav,aside,[role=navigation],[role=complementary],[role=toolbar],[role=menu],[role=dialog]";
  const roots=[...document.querySelectorAll("main,[role=main],#drive_main_page")].filter(visible);
  const gridSelector="[role=grid],[role=listbox],[role=treegrid],table,[role=list]";
  const rowSelector="[role=row],[role=listitem],[role=option],tr";
  const ids="[data-id],[data-item-id],[data-file-id],[data-target-id]";
  const within=e=>!e.closest(excluded)&&!!(e.closest(gridSelector)||roots.some(r=>r.contains(e)));
  const getId=e=>["data-id","data-item-id","data-file-id","data-target-id"].map(k=>e.getAttribute(k)||"").find(v=>/^[\w-]+$/.test(v))||"";
  const linkInfo=e=>{try{const u=new URL(e.getAttribute("href"),location.href);if(u.protocol!=="https:"||!["drive.google.com","docs.google.com"].includes(u.hostname))return null;const id=u.pathname.match(/\/(?:file|document|presentation|spreadsheets)\/d\/([\w-]+)/)?.[1]||u.pathname.match(/\/folders\/([\w-]+)/)?.[1]||(u.pathname==="/open"?u.searchParams.get("id"):"");return id&&/^[\w-]+$/.test(id)?{id,href:u.href}:null;}catch{return null;}};
  const extension=/\.(?:pdf|docx?|pptx?|xlsx?|odt|odp|ods|rtf|txt|csv|mp4|m4v|mov|webm|avi|mkv|wmv|mpg|mpeg|3gp|mp3|wav|m4a|aac|ogg|opus|flac|wma)$/i;
  const grids=[...document.querySelectorAll(gridSelector)].filter(e=>visible(e)&&within(e));
  const candidates=[...new Set([...document.querySelectorAll(rowSelector),...document.querySelectorAll(ids)])].filter(e=>visible(e)&&within(e));
  let scroller=null;
  for(const node of [...grids,...candidates]){
    for(let e=node;e&&e!==document.body;e=e.parentElement){
      if(e.clientHeight>40&&e.scrollHeight>e.clientHeight+4&&/(?:auto|scroll)/.test(getComputedStyle(e).overflowY)){scroller=e;break;}
    }
    if(scroller)break;
  }
  const before=scroller?scroller.scrollTop:0,max=scroller?Math.max(0,scroller.scrollHeight-scroller.clientHeight):0;
  const rows=[],seen=new Set();let unknown=0;
  for(const el of candidates.slice(0,1200)){
    try{
      if(el.querySelector("[role=columnheader],th")||el.getAttribute("role")==="columnheader")continue;
      if(el.parentElement?.closest(rowSelector)&&within(el.parentElement.closest(rowSelector)))continue;
      const semantic=el.matches(rowSelector)&&!!el.closest(gridSelector);
      if(!semantic&&!el.hasAttribute("data-mime-type")&&!el.hasAttribute("data-file-id")&&!el.hasAttribute("data-item-id"))continue;
      if(!semantic&&el.querySelector(rowSelector))continue;
      const nodes=[el,...el.querySelectorAll("[data-name],[data-tooltip],[title],[aria-label],[alt],[role=gridcell],[role=cell],td,[data-mime-type]")].slice(0,120);
      const links=[...el.querySelectorAll("a[href]")].map(linkInfo).filter(Boolean);
      const idsFound=[...new Set([getId(el),...Array.from(el.querySelectorAll(ids),getId),...links.map(x=>x.id)].filter(Boolean))];
      if(idsFound.length!==1){if(idsFound.length||semantic&&nodes.some(n=>extension.test(clean(n.innerText))))unknown++;continue;}
      const id=idsFound[0];
      if(seen.has(id))continue;
      let mime=el.getAttribute("data-mime-type")||el.querySelector("[data-mime-type]")?.getAttribute("data-mime-type")||"";
      const attrs=nodes.flatMap(n=>["data-name","title","data-tooltip","aria-label","alt"].map(k=>clean(n.getAttribute(k)))).filter(Boolean);
      if(!mime){
        if(attrs.some(x=>/^(?:folder|โฟลเดอร์)$/i.test(x)))mime="application/vnd.google-apps.folder";
        else if(attrs.some(x=>/^(?:shortcut|ทางลัด)$/i.test(x)))mime="application/vnd.google-apps.shortcut";
        else if(attrs.some(x=>/^(?:PDF(?: file)?|ไฟล์ PDF)$/i.test(x)))mime="application/pdf";
        else if(attrs.some(x=>/^(?:video(?: file)?|ไฟล์วิดีโอ)$/i.test(x)))mime="video/unknown";
        else if(attrs.some(x=>/^(?:audio(?: file)?|ไฟล์เสียง)$/i.test(x)))mime="audio/unknown";
      }
      const names=[...attrs,...nodes.flatMap(n=>String(n.innerText||"").split(/\r?\n/).map(clean))].map(s=>s.replace(/^(?:File|Name|PDF(?: file)?|ไฟล์ PDF|ชื่อ)\s*[:：]\s*/i,""));
      const explicitName=el.getAttribute("data-name")||el.querySelector("[data-name]")?.getAttribute("data-name");
      const name=clean(explicitName)||names.find(x=>x.length<=300&&extension.test(x))|| (mime?clean(el.querySelector("[role=gridcell],[role=cell],td")?.innerText).split("\n")[0]:"");
      if(!name||name.length>300){unknown++;continue;}
      seen.add(id);rows.push({id,name,mime,href:links.find(l=>l.id===id)?.href||""});
    }catch{unknown++;}
  }
  const gate=clean([...document.querySelectorAll("h1,h2,[role=heading],[role=alert],[role=dialog]")].filter(visible).map(e=>e.innerText).join(" ")).slice(0,3000);
  const main=clean([...roots,document.body].map(e=>e?.innerText||"").join(" ")).replace(/[“”‘’]/g,'"');
  const network=navigator.onLine===false||/network error|check your connection|ไม่มีการเชื่อมต่ออินเทอร์เน็ต/i.test(gate);
  const progress=[...document.querySelectorAll("[role=progressbar]")].some(e=>visible(e)&&within(e)&&!e.closest(excluded)&&!/storage|พื้นที่เก็บข้อมูล|quota/i.test(clean(e.getAttribute("aria-label"))));
  const busy=[...document.querySelectorAll("[aria-busy=true]")].some(e=>visible(e)&&within(e));
  const empty=!rows.length&&!unknown&&!network&&!progress&&/(?:this folder is empty|no files in this folder|โฟลเดอร์นี้ว่างเปล่า|ไม่มีไฟล์ในโฟลเดอร์นี้|drop files here\s+or use the ["']?new["']? button)/i.test(main);
  const loading=progress||(busy&&!empty);
  const expected=Math.max(0,...grids.map(e=>Number(e.getAttribute("aria-rowcount")||0)).filter(Number.isFinite));
  const current={url:location.href,rows,unknown,loading,network,empty,ready:document.readyState!=="loading",gate,top:before,max,scrollable:!!scroller,expected,gridCount:grids.length,truncated:candidates.length>1200};
  if(scroller&&action==="reset")scroller.scrollTop=0;
  if(scroller&&action==="advance")scroller.scrollTop=Math.min(max,before+Math.max(40,Math.floor(scroller.clientHeight*0.7)));
  return current;
}
export function mergeFolderPages(pages,id){
  const rows=new Map();let last=null,emptyRun=0,bottomRun=0,startSeen=false,unsafe=false;
  for(const p of pages){
    if(!p||driveFolderId(p.url)!==id){emptyRun=0;bottomRun=0;continue;}
    last=p;
    if(!p.network&&p.ready&&!p.loading&&p.top<=2)startSeen=true;
    for(const r of p.rows||[])if(/^[\w-]+$/.test(r.id||"")&&r.name)rows.set(r.id,{...rows.get(r.id),...r});
    if(p.unknown||p.truncated)unsafe=true;
    const clean=p.ready&&!p.loading&&!p.network&&!p.unknown&&!p.truncated;
    emptyRun=clean&&p.empty&&!rows.size?emptyRun+1:0;
    bottomRun=clean&&p.gridCount>0&&p.top>=p.max-2&&(p.rows||[]).length?bottomRun+1:0;
  }
  const fail=(reason)=>({complete:true,status:"failed",reason,rows:[]});
  if(last&&!rows.size&&!last.network){
    if(/you need access|request access|access denied|you don.t have (?:permission|access)|ขอ(?:สิทธิ์|การ)เข้าถึง|คุณไม่มีสิทธิ์เข้าถึง/i.test(last.gate||""))return fail("access_denied");
    if(/(?:file|folder) (?:you have requested )?(?:does not exist|was deleted|not found)|ไม่พบ(?:ไฟล์|โฟลเดอร์)ที่(?:คุณ)?(?:ร้องขอ|ต้องการ)|ถูกลบ/i.test(last.gate||""))return fail("link_unavailable");
    if(emptyRun>=2)return {complete:true,status:"empty",reason:"empty_folder",rows:[]};
  }
  const complete=!!(rows.size&&startSeen&&bottomRun>=2&&!unsafe&&(!last.expected||rows.size>=last.expected-1));
  return {complete,status:complete?"complete":rows.size?"partial":"review",reason:complete?"inventory_complete":rows.size?"inventory_partial":"inventory_unconfirmed",rows:[...rows.values()]};
}
