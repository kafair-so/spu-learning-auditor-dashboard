import {driveFolderId,driveFileId,folderIntent,rowType,readDriveInventoryPage,mergeFolderPages,expandFolderRows,deduplicateFolderEvidence} from "./drive-folder-content.js";

const cancelled=e=>e?.name==="AuditCancelled";
export async function inspectDriveInventory(url,io){
  const id=driveFolderId(url);
  if(!id)return {complete:false,status:"review",reason:"invalid_folder",rows:[],attempts:[]};
  if(!await io.permission())return {complete:false,status:"review",reason:"extension_permission",rows:[],attempts:[]};
  const collected=new Map(),attempts=[];
  let finalReason="inventory_unconfirmed";
  for(let attempt=0;attempt<3;attempt++){
    let tab, pages=[], outcome={complete:false,status:"review",reason:"inventory_unconfirmed",rows:[]};
    try{
      await io.check();
      tab=await io.open(url,attempt?18000:10000);
      const poll=async()=>{
        let idle=0,lastTop=-1,lastCount=-1;
        try{await io.read(tab,"reset",readDriveInventoryPage);}catch(e){if(cancelled(e))throw e;}
        for(let step=0;step<90;step++){
          await io.check();
          try{
            const page=await io.read(tab,"observe",readDriveInventoryPage);
            if(page?.login){outcome={complete:false,status:"review",reason:"login_required",rows:[]};break;}
            if(page){
              pages.push(page);
              outcome=mergeFolderPages(pages,id);
              if(outcome.complete)break;
              if(page.top===lastTop&&outcome.rows.length===lastCount)idle++;else idle=0;
              lastTop=page.top;lastCount=outcome.rows.length;
              if(page.rows?.length&&!page.loading&&page.top<page.max-2&&idle<7){
                await io.read(tab,"advance",readDriveInventoryPage);
              }
              if(idle>=7)break;
            }else if(++idle>=7)break;
          }catch(e){if(cancelled(e))throw e;if(++idle>=7)break;}
          await io.wait(step<3?850:550);
        }
      };
      if(attempt===2)await io.foreground(tab,poll);else await poll();
    }catch(e){
      if(cancelled(e))throw e;
      outcome={...mergeFolderPages(pages,id),reason:"local_error"};
    }finally{
      if(tab?.id)await io.close(tab);
    }
    for(const row of outcome.rows||[])collected.set(row.id,row);
    finalReason=outcome.reason;
    attempts.push({attempt:attempt+1,status:outcome.status,reason:outcome.reason,visibleFiles:outcome.rows.length,polls:pages.length});
    if(outcome.complete&&outcome.status==="complete"){
      // A completed fresh traversal is authoritative. Never merge stale files
      // from a prior incomplete traversal into a complete current inventory.
      return {...outcome,attempts};
    }
    if(outcome.complete&&!collected.size&&["empty","failed"].includes(outcome.status))return {...outcome,attempts};
    if(attempt<2)await io.wait(500*(attempt+1));
  }
  return {complete:false,status:collected.size?"partial":"review",reason:collected.size?"inventory_partial":finalReason,rows:[...collected.values()],attempts};
}
export async function walkDriveInventory(rootUrl,io,pageCache=new Map()){
  const visited=new Set(),rows=[],events=[];
  let complete=true,rootStatus="complete",reason="inventory_complete";
  async function visit(url,path,depth){
    await io.check();
    const id=driveFolderId(url);
    if(!id||visited.has(id)||depth>3||visited.size>=50||rows.length>=1500){
      complete=false;events.push({status:"review",reason:"folder_limit_or_cycle",depth});return;
    }
    visited.add(id);
    let inventory=pageCache.get(id);
    if(!inventory){inventory=await inspectDriveInventory(url,io);if(inventory.complete)pageCache.set(id,inventory);}
    events.push({folderId:id,depth,status:inventory.status,reason:inventory.reason,attempts:inventory.attempts});
    if(depth===0){rootStatus=inventory.status;reason=inventory.reason;}
    if(!inventory.complete||depth>0&&inventory.status==="failed")complete=false;
    for(const row of inventory.rows||[]){
      if(rows.length>=1500){complete=false;break;}
      if(rowType(row)==="folder"){
        const child=driveFolderId(row.href)===row.id?row.href:"https://drive.google.com/drive/folders/"+row.id;
        await visit(child,[...path,row.name],depth+1);
      }else if(rowType(row)==="shortcut"){complete=false;}
      else rows.push({...row,path});
    }
  }
  await visit(rootUrl,[],0);
  return {complete,status:complete?rootStatus:rows.length?"partial":"review",reason:complete?reason:"inventory_partial",rows,events};
}
export function applyFolderMedia(item,media,clock){
  const isPodcast=item.kind==="podcast", seconds=Number(media?.durationSeconds||0);
  const failed=["access_denied","login_required","link_unavailable","link_error","no_video","empty_media","cloud_folder","permission_required"].includes(media?.mediaStatus);
  const valid=!failed&&seconds>0&&Number.isFinite(seconds)&&media?.source!=="title-declared-duration"&&media?.accessible!==false&&(isPodcast?media?.mediaType==="audio":media?.mediaType!=="audio");
  // The provider reader cannot replace row identity, session, or role.
  for(const key of ["accessible","mediaStatus","mediaType","source","accessNote","mediaDetected","durationReadComplete","attempts","polls","refreshAttempts","fastMetadataMs","unconfirmedDurationSeconds"])if(media&&key in media)item[key]=media[key];
  item.durationSeconds=valid?Math.round(seconds):null;
  if(isPodcast){
    item.mediaType=media?.mediaType==="video"?"video":"audio";
    item.folderObservedDurationSeconds=valid?Math.round(seconds):null;
    item.folderObservedDurationSource=valid?media.source||"":null;
    // Existing DL Podcast confirmation policy is unchanged; this observed
    // value is evidence only and never confers a payment score.
    item.durationSeconds=null;
    item.accessNote=valid?"อ่านเวลา Podcast จากปลายทางได้ "+clock(seconds)+" · แสดงเป็นหลักฐาน ไม่ใช่เวลาที่ผู้ตรวจยืนยัน":item.accessNote||"พบไฟล์เสียง แต่ยังอ่านเวลาไม่ได้";
  }else if(item.kind==="video_candidate"){
    item.kind="video";item.mediaReviewRequired=true;item.mediaReviewDecision="pending";
    item.classification={...item.classification,kind:"video",contextConflict:true,requiresReview:true};
    item.accessNote=(item.accessNote||"")+" · ต้องยืนยันประเภทการบันทึก";
  }
  if(!isPodcast&&media?.mediaType==="audio"){
    item.kind="video";item.durationSeconds=null;item.mediaStatus="no_video";
    item.accessNote="ไฟล์ที่เปิดเป็นเสียง ไม่ใช่วิดีโอ";
  }
  return item;
}
export async function expandCourseDriveFolders(activities,{io,readMedia,runBounded,clock,onProgress=async()=>{}}){
  const parents=activities.filter(a=>a.kind==="drive_folder"),pageCache=new Map(),rootCache=new Map(),sessions=new Map(),children=[];
  for(const parent of parents){
    if(!sessions.has(parent.folderRootId))sessions.set(parent.folderRootId,new Set());
    if(parent.auditSession)sessions.get(parent.folderRootId).add(parent.auditSession);
  }
  for(const parent of parents){
    await io.check();
    let inventory=rootCache.get(parent.folderRootId);
    if(!inventory){
      await onProgress(parent);
      inventory=await walkDriveInventory(parent.externalUrl,io,pageCache);
      rootCache.set(parent.folderRootId,inventory);
    }
    const expanded=parent.auditSession?expandFolderRows(parent,inventory,[...sessions.get(parent.folderRootId)]):{items:[],pending:parent.folderRoles||[]};
    parent.folderStatus=inventory.status;parent.folderReason=inventory.reason;
    parent.folderPendingRoles=expanded.pending;parent.folderEvents=inventory.events;
    parent.folderFileCount=inventory.rows.length;
    parent.accessNote=inventory.status==="empty"?"เปิดโฟลเดอร์ได้ แต่ไม่มีไฟล์":inventory.status==="failed"?"เปิดปลายทางไม่ได้: "+inventory.reason:"พบไฟล์ "+inventory.rows.length+" รายการ"+(inventory.complete?"":" · ยังตรวจรายการไม่ครบ");
    children.push(...expanded.items);
  }
  const observed=new Map(),inFlight=new Map();
  for(const a of activities){
    const id=driveFileId(a.externalUrl||a.href);
    if(id&&a.durationSeconds&&a.source!=="title-declared-duration"&&a.mediaStatus==="duration_read"&&a.kind==="video")observed.set("video:"+id,a);
  }
  await runBounded(children.filter(a=>["video","video_candidate","podcast"].includes(a.kind)),async(a)=>{
    await io.check();
    const podcast=a.kind==="podcast",key=(podcast?"podcast":"video")+":"+a.folderFileId;
    try{
      let media=observed.get(key);
      if(media){media={durationSeconds:media.durationSeconds,source:"same-course-verified-file",mediaStatus:media.mediaStatus,mediaType:media.mediaType,accessible:media.accessible};}
      else{
        if(!inFlight.has(key))inFlight.set(key,Promise.resolve().then(()=>readMedia(a.externalUrl)));
        media=await inFlight.get(key);
      }
      applyFolderMedia(a,media,clock);
      if(a.durationSeconds>0&&!podcast)observed.set(key,a);
    }catch(e){
      if(cancelled(e))throw e;
      a.durationSeconds=null;a.mediaStatus="duration_pending";a.accessNote="ระบบตรวจอ่านระยะเวลาไฟล์ไม่ได้หลังตรวจซ้ำ";
    }
  },{concurrency:2,deadline:Number.POSITIVE_INFINITY});
  return children;
}
