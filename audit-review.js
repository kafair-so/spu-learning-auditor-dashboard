(() => {
  const $=id=>document.getElementById(id);
  const esc=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const badge=status=>status?`<span class="status ${AuditBridge.COLORS[status]}">${AuditBridge.LABELS[status]}</span>`:"—";
  const uiText=value=>window.OOEI18n?.text(value)??value;
  const locale=()=>window.OOEI18n?.current?.()==="en"?"en-US":"th-TH";
  const score=value=>value!==null&&value!==""&&Number.isFinite(Number(value))?Number(value).toLocaleString(locale()):"—";
  const CATALOG_URL="https://docs.google.com/spreadsheets/d/e/2PACX-1vSrdzF0uLqoeVFjT2Dovsl3l82J7PdBgnTk2g_0VZTSMsZyceTrOgUn4l-JLixxY34FVqxzhMhqUQNP/pub?gid=131857057&single=true&output=csv";
  const maxScore=record=>Number.isFinite(Number(record.maxScore))?Number(record.maxScore):110;
  const isSuperAdmin=()=>["owner","super_admin"].includes(window.OOEReviewer?.role);
  const auditTime=value=>{const time=new Date(value||"");return Number.isNaN(time.valueOf())?"—":time.toLocaleString(locale(),{dateStyle:"medium",timeStyle:"short"});};
  const reportTime=value=>{
    const t=new Date(value||"");
    if(Number.isNaN(t.valueOf()))return '<span class="muted">—</span>';
    return `<div class="report-date">${esc(t.toLocaleDateString(locale(),{day:"numeric",month:"short",year:"numeric"}))}</div><div class="report-time">${esc(t.toLocaleTimeString(locale(),{hour:"2-digit",minute:"2-digit"}))} น.</div>`;
  };
  const reportCourse=record=>{
    const raw=String(record.courseProfile||record.courseTitle||record.courseUrl||"");
    const suffix=raw.match(/\[([^\[\]]+)\]\s*$/);
    const profile=suffix?suffix[1]:raw;
    const title=suffix?raw.slice(0,suffix.index).trim():"";
    return `<div class="report-course-code">${esc(record.courseCode||record.courseId||"—")}</div>${title?`<div class="report-course-title">${esc(title)}</div>`:""}<div class="report-course-profile">${esc(profile)}</div>`;
  };
  const reportBadge=(status,published=false)=>status?`<span class="status ${esc(published&&status==="has_content"?"red":AuditBridge.COLORS[status]||"gray")}">${esc(AuditBridge.LABELS[status]||status)}</span>`:'<span class="muted">—</span>';
  const reportColumns=superAdmin=>superAdmin?8:5;
  const errorDetail=record=>{
    const source=record||{};
    const detail=source.errorReport||source.errorDetails||source.errorMessage||source.error||source.failureReason||source.reason||source.internalNote||"";
    if(typeof detail==="string"&&detail.trim())return detail.trim();
    if(detail&&typeof detail==="object")return JSON.stringify(detail,null,2);
    const quality=source.qualityGate?.failures;
    return Array.isArray(quality)&&quality.length?quality.join(" · "):"ระบบไม่ได้บันทึกรายละเอียดสาเหตุไว้ กรุณาตรวจสอบการเชื่อมต่อและสั่งตรวจใหม่";
  };
  const reasonLabel=value=>({content_exists_but_cannot_reach_threshold:"มีเนื้อหา แต่คะแนนยังไม่ถึงเกณฑ์",no_content:"ไม่พบเนื้อหาที่ใช้คิดคะแนน",score_reaches_threshold:"คะแนนถึงเกณฑ์แล้ว",review_can_change_outcome:"ผ่านเกณฑ์และไม่ต้องแก้ไข",successful_scan_found_no_course_content:"ไม่พบเนื้อหาที่ใช้คิดคะแนน",audit_completed_no_content:"ไม่พบเนื้อหาที่ใช้คิดคะแนน",audit_failed:"ระบบตรวจไม่สำเร็จ",legacy_12569_below_threshold_or_gate_failed:"คะแนนไม่ถึงเกณฑ์ หรือองค์ประกอบบังคับไม่ครบ",legacy_12569_score_and_gates_passed:"คะแนนและองค์ประกอบบังคับผ่านเกณฑ์",legacy_12569_review_can_change_outcome:"หลักฐานที่ต้องพิจารณาอาจเปลี่ยนผลตรวจ",legacy_review_can_change_outcome:"หลักฐานที่ต้องพิจารณาอาจเปลี่ยนผลตรวจ",legacy_structure_review_required:"ต้องตรวจสอบความครบถ้วนของโครงสร้างรายวิชา"}[String(value||"")]||value||"");
  const csvCell=value=>`"${String(value??"").replace(/"/g,'""')}"`;
  document.head.insertAdjacentHTML("beforeend",`<style>
    [hidden]{display:none!important}.theme-toggle{display:inline-flex;align-items:center;gap:8px;padding:8px 11px!important;border:1px solid rgba(255,255,255,.28)!important;background:rgba(255,255,255,.12)!important;color:#fff!important}.theme-knob{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#fff;color:#174e9b;font-size:13px}.extension-check{display:inline-flex;align-items:center;justify-content:center;gap:8px;width:100%;margin-top:14px;border:1px solid rgba(255,255,255,.35)!important;background:rgba(255,255,255,.12)!important;color:#fff!important}.extension-check.ok{background:#e5f7ee!important;border-color:#9cdeba!important;color:#08704a!important}.extension-check.error{background:#fff1f2!important;border-color:#f3b7be!important;color:#a61b2b!important}.theme-dark{--bg:#101928;--ink:#e5edf7;--muted:#9fb3c8;--line:#30445e;--navy:#e5edf7}.theme-dark .panel,.theme-dark .admin-drawer,.theme-dark .auth-chip{background:#182437;border-color:#30445e;box-shadow:0 10px 28px rgba(0,0,0,.22)}.theme-dark .audit-command-center{background:linear-gradient(135deg,#19283d,#15243a 64%,#123456)!important;border-color:#31527a!important}.theme-dark .command-title h2,.theme-dark .edition-card h3,.theme-dark .install-card h3,.theme-dark .table-head h2{color:#f4f8ff}.theme-dark .worker-console,.theme-dark .worker-progress,.theme-dark .queue-feedback{background:#132033;border-color:#345574;color:#cbdcf2}.theme-dark .progress-track{background:#2a405d}.theme-dark .drawer-link{background:#182437;color:#e5edf7}.theme-dark .drawer-link:hover,.theme-dark .drawer-link.active{background:#213955;color:#fff}.theme-dark .extension-compare .panel,.theme-dark .install-card,.theme-dark .update-note{background:#182437}.theme-dark .edition-card p,.theme-dark .install-card p,.theme-dark .update-note p{color:#b7c9df}
  </style>`);
  document.head.insertAdjacentHTML("beforeend",`<style>
    .queue-overview{display:grid;grid-template-columns:minmax(180px,.8fr) minmax(0,1.5fr);gap:18px;margin:22px 0 0;position:relative;z-index:1}.queue-orbit{display:grid;place-items:center;min-height:190px;border:1px solid #d7e5f6;border-radius:18px;background:linear-gradient(145deg,#fff,#eef6ff)}.queue-orbit-ring{display:grid;place-items:center;width:126px;height:126px;border:10px solid #dceafb;border-top-color:#2d70ce;border-right-color:#5c9bea;border-radius:50%;text-align:center;box-shadow:inset 0 0 0 1px #c7d9ef}.queue-orbit-ring strong{display:block;color:#113b6a;font-size:28px;line-height:1}.queue-orbit-ring span{font-size:11px;color:#557493}.queue-summary-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.queue-stat{padding:14px;border:1px solid #d9e6f5;border-radius:14px;background:#fff}.queue-stat span{display:block;color:#67809b;font-size:12px;font-weight:700}.queue-stat strong{display:block;margin-top:5px;color:#163d69;font-size:25px}.queue-stat.queue-stat-running{border-color:#b7d9ca;background:#edfaf4}.queue-stat.queue-stat-failed{border-color:#f1ccd0;background:#fff6f7}.queue-now{grid-column:1/-1;display:flex;gap:12px;align-items:center;padding:13px 15px;border-left:4px solid #2a67c7;border-radius:12px;background:#f1f6fd;color:#214e80}.queue-now .pulse-dot{width:10px;height:10px;border-radius:50%;background:#2db47d;box-shadow:0 0 0 5px rgba(45,180,125,.12)}.queue-now small{display:block;margin-top:2px;color:#63809c}.monitor-board{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(300px,.9fr);gap:18px}.monitor-feed{display:grid;gap:10px}.monitor-event{display:grid;grid-template-columns:auto 1fr auto;gap:10px;align-items:start;padding:13px;border:1px solid #dbe7f5;border-radius:12px;background:#fff}.monitor-event .event-dot{width:10px;height:10px;margin-top:5px;border-radius:50%;background:#7d93aa}.monitor-event.completed .event-dot{background:#2aaf77}.monitor-event.running .event-dot{background:#347bd6}.monitor-event.failed .event-dot{background:#df5d70}.monitor-event small{color:#6d849d}.monitor-note{margin:0;padding:16px;border-radius:14px;background:#f5f9ff;border:1px solid #d5e4f7;color:#244d78;line-height:1.6}.preflight-card{display:grid;grid-template-columns:auto 1fr;gap:14px;align-items:start;margin:20px 0;padding:18px;border:1px solid #bcd8f4;border-radius:16px;background:linear-gradient(135deg,#edf6ff,#fbfdff);color:#143d69}.preflight-icon{display:grid;place-items:center;width:42px;height:42px;border-radius:13px;background:#d7e9ff;color:#1d5eb4;font-size:21px}.preflight-card h3{margin:0 0 5px}.preflight-card p{margin:0;color:#506e8d;line-height:1.55}.preflight-list{grid-column:1/-1;display:grid;gap:8px;margin:2px 0 0;padding:0;list-style:none}.preflight-list li{display:flex;gap:9px;align-items:flex-start;padding:9px 10px;border-radius:10px;background:rgba(255,255,255,.8)}.preflight-list input{margin-top:3px;accent-color:#2265c7}.preflight-state{font-size:12px;font-weight:800;color:#8a6218}.preflight-list input:checked+span .preflight-state{color:#087650}.preflight-list label{cursor:pointer}.theme-dark .queue-orbit,.theme-dark .queue-stat,.theme-dark .monitor-event{background:#122238;border-color:#304c6a}.theme-dark .queue-orbit-ring{border-color:#315275;border-top-color:#61a6ff;border-right-color:#4187dc}.theme-dark .queue-orbit-ring strong,.theme-dark .queue-stat strong{color:#edf6ff}.theme-dark .queue-now,.theme-dark .monitor-note{background:#10243b;border-color:#315675;color:#d5e9ff}.theme-dark .preflight-card{background:linear-gradient(135deg,#102944,#142238);border-color:#315978;color:#edf6ff}.theme-dark .preflight-card p{color:#b6cce4}.theme-dark .preflight-list li{background:#0d1b2d}
    @media(max-width:850px){.queue-overview,.monitor-board{grid-template-columns:1fr}.queue-summary-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:520px){.queue-summary-grid{grid-template-columns:1fr 1fr}.queue-now{align-items:flex-start}}
  </style>`);
  document.head.insertAdjacentHTML("beforeend",`<style>
    /* A complete dark palette: every interactive surface keeps visible text and a clear action state. */
    body.theme-dark{--bg:#0b1322;--ink:#edf5ff;--muted:#aec0d5;--line:#2b4059;--navy:#edf5ff;background:radial-gradient(circle at 78% -15%,#173861 0,transparent 31%),#0b1322;color:var(--ink)}
    .theme-dark .topbar{background:linear-gradient(110deg,#0b1d35,#143c67)}
    .theme-dark .topbar p,.theme-dark .admin-brand .eyebrow{color:#c7ddf5}
    .theme-dark .panel,.theme-dark .admin-drawer,.theme-dark .auth-chip{background:#121f31!important;border-color:#2b4059!important;color:#edf5ff;box-shadow:0 12px 32px rgba(0,0,0,.32)!important}
    .theme-dark .notice,.theme-dark .admin-intro,.theme-dark .result-summary,.theme-dark .manual-review,.theme-dark .update-note{background:#14243a!important;border-color:#31506f!important;color:#edf5ff}
    .theme-dark .admin-intro p,.theme-dark .section-head p,.theme-dark .table-head p,.theme-dark .muted,.theme-dark .field label,.theme-dark .kpi span,.theme-dark .drawer-link small,.theme-dark .install-card p,.theme-dark .edition-card p,.theme-dark .update-note p,.theme-dark .review-hint{color:#aec0d5!important}
    .theme-dark h1,.theme-dark h2,.theme-dark h3,.theme-dark strong,.theme-dark .kpi strong,.theme-dark .table-head h2,.theme-dark .command-title h2,.theme-dark .edition-card h3,.theme-dark .install-card h3{color:#f7fbff!important}
    .theme-dark button:not(.primary):not(.action-button):not(.review-pass):not(.review-fail),.theme-dark .button:not(.primary),.theme-dark .nav a:not(.active){background:#253a53!important;border:1px solid #3e5d7e!important;color:#eef6ff!important}
    .theme-dark button:not(:disabled):hover,.theme-dark .button:hover,.theme-dark .nav a:hover{background:#314c6b!important;border-color:#6f9fd0!important}
    .theme-dark .primary,.theme-dark .action-button,.theme-dark button.primary{background:linear-gradient(135deg,#2d7ce6,#1754b5)!important;border-color:#64a6ff!important;color:#fff!important;box-shadow:0 8px 20px rgba(23,84,181,.28)}
    .theme-dark .danger{background:#4b2631!important;border-color:#a95969!important;color:#ffe6ea!important}
    .theme-dark input,.theme-dark select,.theme-dark textarea,.theme-dark .file-input,.theme-dark .review-edit select{background:#0e1928!important;border-color:#3b5875!important;color:#edf5ff!important}
    .theme-dark input::placeholder,.theme-dark textarea::placeholder{color:#86a0bd!important}
    .theme-dark option{background:#0e1928;color:#edf5ff}
    .theme-dark .audit-command-center{background:linear-gradient(135deg,#162b45,#10253d 65%,#153c67)!important;border-color:#35618f!important}
    .theme-dark .worker-console,.theme-dark .worker-progress,.theme-dark .queue-feedback{background:#0e1b2c!important;border-color:#315372!important;color:#dcecff!important}
    .theme-dark .worker-chip{background:#263d57!important;color:#dcecff!important}.theme-dark .worker-chip.running{background:#123d35!important;color:#8df0c8!important}
    .theme-dark .progress-track{background:#263d57!important}.theme-dark .progress-fill{background:linear-gradient(90deg,#3c8cff,#75bbff)!important}
    .theme-dark .drawer-link{background:transparent!important;border-color:transparent!important;color:#edf5ff!important}.theme-dark .drawer-link:hover,.theme-dark .drawer-link.active{background:#213d5d!important;border-color:#5b8fc4!important;color:#fff!important}.theme-dark .drawer-link .menu-icon{background:#2a4563!important;color:#dcecff!important}
    .theme-dark .section-icon,.theme-dark .edition-icon{background:#203b5b!important;color:#9dcbff!important}.theme-dark .edition-icon.local{background:#163f37!important;color:#91e5c6!important}
    .theme-dark .extension-hero{background:linear-gradient(135deg,#0d2848,#1d5aa8)!important}.theme-dark .extension-compare .panel,.theme-dark .install-card{background:#121f31!important;border-color:#2b4059!important}
    .theme-dark th{background:#1d324a!important;color:#dcecff!important;border-color:#36516d!important}.theme-dark td{border-color:#273d55!important}.theme-dark tbody tr:hover{background:#172b41!important}
    .theme-dark .status.yellow{color:#2d2400!important}.theme-dark .review-buttons button{background:#17283b!important;color:#d7e9ff!important}.theme-dark .review-buttons .review-pass{border-color:#4bb989!important;color:#9af0c9!important}.theme-dark .review-buttons .review-fail{border-color:#e07a8b!important;color:#ffc3cc!important}
    .theme-dark .auth-chip button{background:#2f6fbd!important;color:#fff!important;border-color:#6faaf2!important}
  </style>`);

  document.head.insertAdjacentHTML("beforeend",`<style>
    .queue-courses{grid-column:1/-1;border:1px solid #d7e5f6;border-radius:16px;background:#fff;overflow:hidden}
    .queue-courses-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;border-bottom:1px solid #dbe7f5}
    .queue-courses-head h3{margin:0;color:#163d69;font-size:16px}.queue-courses-head span{color:#5f7893;font-size:12px;font-weight:800}
    .queue-courses-actions,.queue-course-actions{display:flex;align-items:center;justify-content:flex-end;gap:10px}.queue-clear-all,.queue-remove-one{border-color:#e5a7ad!important;background:#fff5f6!important;color:#a52b39!important;font-weight:800}.queue-clear-all:disabled,.queue-remove-one:disabled{opacity:.5;cursor:not-allowed}.queue-running-note{font-size:11px;color:#6b8199;white-space:nowrap}
    .queue-course-list{display:grid;max-height:360px;overflow:auto}
    .queue-course-item{display:grid;grid-template-columns:minmax(145px,.7fr) minmax(220px,1.5fr) minmax(190px,auto);gap:12px;align-items:center;padding:12px 16px;border-bottom:1px solid #e5edf7}
    .queue-course-item:last-child{border-bottom:0}.queue-course-item strong{display:block;color:#173f6d}.queue-course-item small{display:block;margin-top:3px;color:#6b8199}
    .queue-course-status{display:inline-flex;align-items:center;gap:6px;justify-self:end;padding:5px 9px;border-radius:999px;background:#e8f2ff;color:#1c5ca8;font-size:12px;font-weight:800}
    .queue-course-status.running{background:#e5f7ee;color:#08704a}.queue-course-empty{padding:22px;text-align:center;color:#6b8199}
    .theme-dark .queue-courses{background:#122238;border-color:#304c6a}.theme-dark .queue-courses-head,.theme-dark .queue-course-item{border-color:#2b4059}
    .theme-dark .queue-courses-head h3,.theme-dark .queue-course-item strong{color:#edf6ff}.theme-dark .queue-courses-head span,.theme-dark .queue-course-item small,.theme-dark .queue-course-empty{color:#aec0d5}
    .theme-dark .queue-course-status{background:#203d61;color:#b9dcff}.theme-dark .queue-course-status.running{background:#153f37;color:#94ebca}.theme-dark .queue-clear-all,.theme-dark .queue-remove-one{background:#42232a!important;border-color:#8e4c58!important;color:#ffc5cd!important}
    @media(max-width:650px){.queue-courses-head{align-items:flex-start}.queue-courses-actions{align-items:flex-end;flex-direction:column}.queue-course-item{grid-template-columns:1fr}.queue-course-item>div:nth-child(2){grid-column:auto;grid-row:auto}.queue-course-actions{justify-content:space-between}}
  </style>`);
  function setMessage(text,type="ok"){$("message").textContent=text;$("message").className=`message ${type}`;}
  function setQueueMessage(text,type="ok"){$("queueMessage").textContent=text;$("queueMessage").className=`message ${type}`;}
  function setWorkerMessage(text,type="ok"){$("workerMessage").textContent=text;$("workerMessage").className=`message ${type}`;}
  function setAccessMessage(text,type="ok"){$("accessMessage").textContent=text;$("accessMessage").className=`message ${type}`;}
  async function reconcileGr(plan=null){
    if(queueBusy)return;
    const box=$("grChanges"),apply=!!plan;
    const checked=$("confirmGrAbsence")?.checked===true;
    setQueueBusy(true,apply?"กำลังบันทึกรายวิชา GR…":"กำลังเทียบรายวิชา GR กับข้อมูลกลาง…");
    box.hidden=true;box.replaceChildren();
    try{
      const p=await AuditApi.reconcileGr(apply?{mode:"apply",token:plan.token,checked}:{mode:"preview"});
      if(apply){
        setQueueMessage("ซิงก์แล้ว "+p.count+" รายวิชา · เพิ่ม "+p.addedCount+" · เปลี่ยนข้อมูล "+p.updatedCount+" · นำออก "+p.retiredCount+" · ไม่ได้สร้างคิวใหม่");
        const reload=await Promise.allSettled([loadResults(),loadQueueOverview(),loadCourseCatalog()]);
        if(reload.some(x=>x.status==="rejected"))setQueueMessage("บันทึกแล้ว แต่รีเฟรชไม่ครบ กรุณาโหลดหน้าใหม่","error");
        return;
      }
      const total=p.added.length+p.updated.length+p.removed.length;
      if(!total){setQueueMessage("ตรวจสอบแล้ว รายชื่อ GR ตรงกันทั้ง "+p.count+" รายวิชา · ไม่มีการเปลี่ยนแปลง");return;}
      setQueueMessage("");
      box.hidden=false;
      const line=(v)=>{const el=document.createElement("p");el.textContent=v;box.append(el);};
      line("ก่อนซิงก์ "+p.previous+" → หลังซิงก์ "+p.count+" รายวิชา · ยังไม่ได้บันทึก");
      for(const [name,list] of [["เพิ่มหรือคืนเข้า",p.added],["เปลี่ยนข้อมูล",p.updated],["นำออก",p.removed]]){
        if(!list.length)continue;
        const section=document.createElement("details"),heading=document.createElement("summary");
        heading.textContent=name+" "+list.length+" รายวิชา";section.append(heading);section.open=list===p.removed;
        const ul=document.createElement("ul");
        for(const row of list){const li=document.createElement("li");li.textContent=row.code+" ("+row.id+") · "+row.title;ul.append(li);}
        section.append(ul);box.append(section);
      }
      line("ไม่สร้างคิวตรวจใหม่และเก็บประวัติเดิม วิชาที่นำออกจะหยุดงานรอตรวจและงานรอซิงก์ Main Data");
      const confirmBtn=document.createElement("button"),close=document.createElement("button");
      confirmBtn.type=close.type="button";confirmBtn.className="primary";confirmBtn.textContent="ยืนยันซิงก์รายวิชา";close.textContent="ยกเลิก";
      close.onclick=()=>{box.hidden=true;box.replaceChildren();};
      if(p.second==="manual"){
        const link=document.createElement("a");link.href="https://docs.google.com/spreadsheets/d/1q8Dfe2f79ehjk7NsefGGYP6UduajKJDV7E79w1_fKMg/edit#gid=1339443713";link.target="_blank";link.rel="noopener";link.textContent="เปิดชีต 69/1-GR เพื่อตรวจ Course ID ที่จะนำออก";box.append(link);
        const label=document.createElement("label"),tick=document.createElement("input");tick.type="checkbox";tick.id="confirmGrAbsence";confirmBtn.disabled=true;
        tick.onchange=()=>confirmBtn.disabled=!tick.checked;
        label.append(tick," ระบบอ่านชีตนี้ไม่ได้ ฉันตรวจแล้วว่าไม่พบทุก Course ID ที่จะนำออกใน 69/1-GR");box.append(label);
      }
      if(p.second==="verified")line("ตรวจแล้วว่าไม่พบรายการที่จะนำออกในทั้งสองชีต");
      if(p.second==="conflict")line("ยังมีรายการที่จะนำออกใน 69/1-GR จึงระงับการซิงก์");
      else {confirmBtn.onclick=()=>reconcileGr(p);box.append(confirmBtn);}
      box.append(close);
    }catch(e){
      const messages={catalog_course_running:"มีรายวิชาที่กำลังตรวจอยู่ในรายการนำออก โปรดรอให้ตรวจเสร็จ",catalog_shrink_requires_manual_review:"รายชื่อเปลี่ยนเกินขอบเขตที่กำหนด โปรดตรวจสอบชีต",verify_gr_sheet:"โปรดตรวจรายชื่อใน 69/1-GR",catalog_changed_during_sync:"รายชื่อเปลี่ยนระหว่างตรวจ กรุณาซิงก์ใหม่",catalog_sync_recheck:"บันทึกไม่ได้ กรุณาเทียบรายชื่ออีกครั้ง"};
      setQueueMessage(messages[e.message]||"ซิงก์รายวิชาไม่สำเร็จ · "+e.message,"error");
    }finally{setQueueBusy(false);}
  }
  $("grSync")?.addEventListener("click",()=>reconcileGr());
  function setQueueBusy(busy,text="กำลังเตรียมคิวตรวจ…"){
    queueBusy=busy;
    $("queueFeedback").hidden=!busy;$("queueFeedbackText").textContent=text;
    ["grSync","queueMissing","refreshAll","queueScope","queueCourseSearch","queueCourseSelect","queueCourseAdd","queueCriteriaMode","queueCatalogReload","queueClearAll"].forEach(id=>{const element=$(id);if(element)element.disabled=busy;});
    document.querySelectorAll(".queue-remove-one").forEach(button=>button.disabled=busy);
    if(!busy&&$("queueClearAll"))$("queueClearAll").disabled=!(queueOverviewData?.pending||[]).some(job=>job.status==="queued");
    populateCoursePicker();
  }
  function setWorkerProgress(percent,label="กำลังเตรียมเครื่องตรวจ",visible=true,detail="",determinate=true){
    const safe=Math.max(0,Math.min(100,Number(percent)||0));
    $("workerProgress").hidden=!visible;$("workerProgressLabel").textContent=label;
    $("workerProgressValue").textContent=detail||`${Math.round(safe)}%`;
    $("workerProgressBar").classList.toggle("indeterminate",visible&&!determinate);
    $("workerProgressBar").style.width=determinate?`${safe}%`:"100%";
    $("workerChip").textContent=visible?"กำลังทำงาน":"พร้อมเชื่อมต่อ";
    $("workerChip").classList.toggle("running",visible);
  }
  let workerRunning=false,workerStopRequested=false,workerTimer=null,processedThisSession=0,records=[],accessUsers=[];
  let workerStepBusy=false,workerStarting=false,workerResetting=false,workerRetry=null,workerNextSheetCheck=0,workerClaimed=null;
  let workerObserved=null,workerCancelling=false,workerSubmitting=false,workerEpoch=0;
  const cancelledWorkerJobs=new Set();
  let workerStopResumeSupported=false,workerResumeRequested=false,workerReloading=false;
  const STOP_RELOAD_KEY="spu-worker-resume-after-stop";
  let workerAuthPrompted=false;
  const WORKER_RETRY_DELAYS=[30000,45000,60000];
  let resultsState="loading",hasLoadedResults=false;
  document.head.insertAdjacentHTML("beforeend",`<style>
    @keyframes ooeShimmer{from{background-position:200% 0}to{background-position:-200% 0}}
    @keyframes ooeEnter{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:translateY(0)}}
    @keyframes ooeSpin{to{transform:rotate(360deg)}}
    .ooe-skeleton{display:inline-block!important;width:65px;height:31px;border-radius:9px;background:linear-gradient(95deg,#dce7f5 20%,#f3f8ff 45%,#dce7f5 70%);background-size:220% 100%;animation:ooeShimmer 1.45s linear infinite;color:transparent!important}
    .ooe-load-state{display:flex;align-items:center;gap:10px;margin:10px 0 14px;padding:12px 15px;background:#edf5ff;border:1px solid #bad5f5;border-radius:12px;color:#244e80;font-weight:700}
    .ooe-load-state.is-error{background:#fff3f2;border-color:#ebaeaa;color:#a33636}
    .ooe-loader{width:17px;height:17px;border:2px solid #b6d3f5;border-top-color:#2464c6;border-radius:50%;animation:ooeSpin .85s linear infinite;flex:none}
    .ooe-load-state.is-error .ooe-loader{display:none}
    .report-intro{display:flex;align-items:center}.report-intro>div{min-width:0}.report-refresh{margin-left:auto;white-space:nowrap}.report-refresh:disabled{cursor:wait;opacity:.72}
    .theme-dark .report-refresh{background:linear-gradient(135deg,#2d7ce6,#1754b5)!important;color:#fff!important}
    .ooe-report-skeleton td{padding:17px!important}.ooe-report-skeleton span{display:block;height:13px;width:75%;border-radius:6px;background:linear-gradient(95deg,#dce7f5,#f3f8ff,#dce7f5);background-size:220% 100%;animation:ooeShimmer 1.45s linear infinite}
    .kpi,.table-panel,.audit-command-center,.admin-intro{animation:ooeEnter .5s ease-out both}
    @media(max-width:700px){.report-intro{flex-wrap:wrap}.report-refresh{width:100%;margin-left:46px}}
    @media(prefers-reduced-motion:reduce){.ooe-skeleton,.ooe-report-skeleton span,.ooe-loader,.kpi,.table-panel,.audit-command-center,.admin-intro{animation:none!important}}
  </style>`);
  function showResultState(state,detail=""){
    resultsState=state;
    let banner=$("ooeResultsState");
    if(!banner){banner=document.createElement("div");banner.id="ooeResultsState";banner.className="ooe-load-state";banner.setAttribute("role","status");banner.setAttribute("aria-live","polite");document.querySelector('[data-admin-panel="reports"] .kpis')?.before(banner);}
    banner.hidden=state==="ready";banner.classList.toggle("is-error",state==="error");
    banner.innerHTML='<span class="ooe-loader" aria-hidden="true"></span><span>'+esc(detail||(state==="loading"?"กำลังโหลดผลตรวจจากระบบกลาง…":state==="error"?"ไม่สามารถโหลดผลตรวจได้ กรุณาลองอีกครั้ง":""))+'</span>';
    if(state==="loading"&&!hasLoadedResults){for(const id of ["pass","review","content","none","failed"]){const element=$(id);if(element){element.textContent="";element.classList.add("ooe-skeleton");}}$("count").textContent="กำลังโหลดข้อมูล…";$("rows").innerHTML=Array.from({length:4},()=>`<tr class="ooe-report-skeleton"><td colspan="${reportColumns(isSuperAdmin())}"><span></span></td></tr>`).join("");}
    else if(state==="error"&&!hasLoadedResults){for(const id of ["pass","review","content","none","failed"]){const element=$(id);if(element){element.classList.remove("ooe-skeleton");element.textContent="—";}}$("count").textContent="ไม่สามารถโหลดข้อมูล";$("rows").innerHTML=`<tr><td colspan="${reportColumns(isSuperAdmin())}" class="empty">โหลดข้อมูลไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่</td></tr>`;}
  }

  function setupReportRefresh(){
    const intro=document.querySelector('[data-admin-panel="reports"] .admin-intro');
    if(!intro||$("refreshReport"))return;
    intro.classList.add("report-intro");
    const button=document.createElement("button");
    button.id="refreshReport";button.type="button";button.className="primary report-refresh";
    button.textContent="↻ อัปเดตข้อมูล";button.setAttribute("aria-label","อัปเดตข้อมูลผลตรวจล่าสุด");
    intro.appendChild(button);
    button.addEventListener("click",async()=>{
      const reload=$("reloadResults");
      button.disabled=true;if(reload)reload.disabled=true;button.textContent="↻ กำลังอัปเดต…";
      try{
        await loadResults();
        button.textContent="✓ อัปเดตแล้ว";
        window.setTimeout(()=>{if(!button.disabled)button.textContent="↻ อัปเดตข้อมูล";},1800);
      }catch(error){
        button.textContent="↻ ลองใหม่";
        setMessage(error.message||String(error),"error");
      }finally{
        button.disabled=false;if(reload)reload.disabled=false;
      }
    });
  }

  function showAdminView(view){
    document.querySelectorAll("[data-admin-panel]").forEach(panel=>panel.hidden=panel.dataset.adminPanel!==view);
    document.querySelectorAll("[data-admin-view]").forEach(button=>button.classList.toggle("active",button.dataset.adminView===view));
    if(view==="audit"||view==="monitor")loadQueueOverview().catch(error=>{if(view==="monitor"&&$("monitorFeed"))$("monitorFeed").innerHTML=`<div class="empty">โหลดสถานะระบบไม่สำเร็จ: ${esc(error.message||error)}</div>`;});
    closeMenu();
  }
  function openMenu(){
    $("adminDrawer").classList.add("open");$("adminScrim").hidden=false;$("menuToggle").setAttribute("aria-expanded","true");
  }
  function closeMenu(){
    $("adminDrawer").classList.remove("open");$("adminScrim").hidden=true;$("menuToggle").setAttribute("aria-expanded","false");
  }

  async function loadResults(message=""){
    showResultState("loading",hasLoadedResults?"กำลังอัปเดตผลตรวจล่าสุด…":"กำลังโหลดผลตรวจจากระบบกลาง…");
    const [result,catalogResult]=await Promise.allSettled([AuditApi.adminResults(),loadCourseCatalog()]);
    if(result.status==="rejected"){showResultState("error",hasLoadedResults?"อัปเดตไม่สำเร็จ กำลังแสดงข้อมูลที่โหลดไว้ก่อนหน้า":"โหลดผลตรวจไม่สำเร็จ: "+String(result.reason?.message||result.reason));throw result.reason;}
    records=result.value.records||[];
    hasLoadedResults=true;
    if(catalogResult.status==="rejected"){
      setMessage("โหลดผลตรวจได้ แต่บัญชีรายวิชากลางยังโหลดไม่สำเร็จ กรุณากดโหลดรายชื่อใหม่ที่หน้าคิว","error");
    }
    render();
    showResultState("ready");
    if(message)setMessage(message);
  }

  async function loadAccessUsers(){
    const result=await AuditApi.accessUsers();
    accessUsers=result.users||[];
    if(result.actorRole)window.OOEReviewer.role=result.actorRole;
    const ownerOption=document.querySelector("[data-owner-option]");if(ownerOption)ownerOption.hidden=result.actorRole!=="owner";
    if($("currentRoleBadge"))$("currentRoleBadge").textContent=result.actorRole==="owner"?"OWNER":result.actorRole==="super_admin"?"SUPER ADMIN":"ADMIN";
    const roleLabel=role=>role==="owner"?"OWNER":role==="super_admin"?"SUPER ADMIN":"ADMIN";
    $("accessList").innerHTML=accessUsers.length?accessUsers.map(user=>{
      const actions=[];
      if(user.can_edit)actions.push(`<button type="button" data-access-edit="${esc(user.email)}">แก้ไข</button>`);
      if(user.can_toggle)actions.push(`<button type="button" data-access-email="${esc(user.email)}" data-access-active="${user.active?"false":"true"}">${user.active?"ปิดสิทธิ์":"เปิดสิทธิ์"}</button>`);
      if(!actions.length)actions.push(`<span class="muted">${user.role==="owner"?"Owner ปัจจุบัน":"บัญชีปัจจุบัน"}</span>`);
      return `<div class="access-item"><div><strong>${esc(user.display_name||user.email)}</strong><div class="muted">${esc(user.email)}</div></div><span class="role-badge ${esc(user.role)}">${roleLabel(user.role)}</span><span class="access-state ${user.active?"active":"inactive"}">${user.active?"ใช้งาน":"ปิดสิทธิ์"}</span><div class="access-actions">${actions.join("")}</div></div>`;
    }).join(""):'<div class="empty">ยังไม่มีรายชื่อผู้ดูแล</div>';
  }

  function resetAccessForm(){
    $("accessForm").reset();$("adminEmail").readOnly=false;$("accessSubmit").textContent="เพิ่มสิทธิ์";$("accessCancel").hidden=true;
  }

  function editAccessUser(email){
    const user=accessUsers.find(item=>item.email===email);if(!user)return;
    $("adminEmail").value=user.email;$("adminEmail").readOnly=true;$("adminName").value=user.display_name||"";$("adminRole").value=user.role;
    $("adminRole").disabled=user.is_current_user&&window.OOEReviewer?.role!=="owner";
    $("accessSubmit").textContent="บันทึกการแก้ไข";$("accessCancel").hidden=false;$("adminName").focus();
  }

  async function setupAccessManagement(){
    if(!["owner","super_admin"].includes(window.OOEReviewer?.role))return;
    document.querySelectorAll("[data-super-admin-only]").forEach(item=>item.hidden=false);
    try{await loadAccessUsers();}catch(error){setAccessMessage(error.message||String(error),"error");}
  }

  function setupReportAccess(){
    const contentCard=$("content")?.parentElement;
    if(contentCard){contentCard.classList.remove("yellow");contentCard.classList.add("orange");const label=contentCard.querySelector("span");if(label)label.textContent="ไม่ผ่านเกณฑ์";}
    const contentOption=[...$("filter").options].find(option=>option.value==="has_content");
    if(contentOption)contentOption.textContent="ไม่ผ่านเกณฑ์";
    if(isSuperAdmin())return;
    ["review","failed"].forEach(id=>{const node=$(id);if(node?.parentElement)node.parentElement.hidden=true;});
    document.querySelectorAll(".report-actions").forEach(node=>node.hidden=true);
    if($("errorReport"))$("errorReport").hidden=true;
    [...$("filter").options].forEach(option=>{if(["needs_review","audit_failed"].includes(option.value))option.remove();});
  }

  const workerStateLabel=state=>state?.status==="running"?`กำลังตรวจ ${state.job?.courseCode||state.job?.courseId||"รายวิชา"}`:state?.status==="result_ready"?"มีผลตรวจรอยืนยันการส่งข้อมูล":state?.status==="paused"?`หยุดไว้ · ${state.job?.courseCode||state.job?.courseId||"รายวิชา"}`:state?.status==="stopping"?"กำลังปล่อยงานเดิม":state?.status==="idle"?"พร้อมรับงาน":"กำลังเริ่มเครื่องตรวจ";
  function updateWorkerControls(){
    $("workerStart").disabled=workerRunning||workerStarting||workerStepBusy||workerResetting||workerReloading;
    $("workerStop").disabled=!workerRunning||workerStopRequested;
    $("workerReset").disabled=workerStepBusy||workerStarting||workerResetting||workerCancelling;
    const cancel=$("workerCancelCurrent");
    if(cancel)cancel.disabled=workerCancelling||workerSubmitting||workerReloading||!workerObserved?.job?.jobId||!["running","starting","result_ready"].includes(workerObserved?.status)||cancelledWorkerJobs.has(workerObserved.job.jobId);
    if(workerCancelling)$("workerStart").disabled=true;
  }
  function scheduleWorker(ms=2500){
    clearTimeout(workerTimer);workerTimer=null;
    if(!workerRunning)return;
    const delay=Math.max(ms,workerRetry?workerRetry.nextAt-Date.now():0);
    workerTimer=setTimeout(()=>{workerTimer=null;void runWorkerStep();},delay);
  }
  function isTransientWorkerSubmit(error){
    const message=String(error?.message||error||"");
    const status=Number(error?.status);
    if(status===408||status===425||status===429||(status>=500&&status<=599))return true;
    if(error?.name==="AbortError"||error?.name==="TimeoutError"||error?.name==="TypeError")return true;
    return /^(?:sheet_status_sync_timeout|sheet_busy|sheet_status_sync_http_(?:408|425|429|5\d\d)|HTTP (?:408|425|429|5\d\d))$/i.test(message)||
      /failed to fetch|networkerror|network request failed|network error|load failed|connection reset|timed out|timeout exceeded/i.test(message);
  }
  function handlePendingSubmission(state,error,knownSaved){
    const jobId=state.job.jobId;
    const label=state.job.courseCode||state.job.courseId||"รายวิชา";
    const reason=String(error?.message||error||"รอยืนยันการซิงก์");
    if(!workerRetry||workerRetry.jobId!==jobId)workerRetry={jobId,attempts:0,nextAt:0};
    const prefix=knownSaved?"บันทึกผลในฐานข้อมูลแล้ว แต่ยังยืนยัน Main Data ไม่ได้":"ยังไม่ได้รับคำยืนยันการส่งผลจากระบบกลาง";
    if(workerStopRequested||!isTransientWorkerSubmit(error)){
      const suffix=workerStopRequested?"หยุดตามคำสั่ง":"พบข้อผิดพลาดที่ต้องตรวจสอบ";
      stopWorker(prefix+" · "+label+" · "+suffix+" · ผลเดิมยังอยู่ใน Extension · กดเปิดเครื่องตรวจเพื่อส่งซ้ำ ("+reason+")","error");
      void Promise.allSettled([loadResults(),loadQueueOverview(),refreshWorkerStatus()]);
      return;
    }
    const delay=WORKER_RETRY_DELAYS[workerRetry.attempts]||300000;
    workerRetry.attempts++;
    workerRetry.nextAt=Date.now()+delay;
    setWorkerProgress(100,"รอยืนยันผล "+label,true,"ส่งซ้ำอัตโนมัติครั้งที่ "+workerRetry.attempts+" ใน "+Math.round(delay/1000)+" วินาที");
    setWorkerMessage(prefix+" · "+label+" · ส่งผลเดิมซ้ำอัตโนมัติครั้งที่ "+workerRetry.attempts+" ใน "+Math.round(delay/1000)+" วินาที ("+reason+")","error");
    scheduleWorker(delay);
  }
  async function refreshWorkerStatus(){
    try{const response=await AuditWorker.status();workerObserved=response.state;updateWorkerControls();$("workerStatus").textContent=`Extension พร้อมใช้งาน · ${workerStateLabel(response.state)}`;return response.state;}
    catch(error){$("workerStatus").textContent="ยังไม่พบ Extension รุ่น Worker";throw error;}
  }
  function renderSheetSyncSummary(summary){
    const node=$("workerSheetSync");if(!node)return;
    if(!summary){node.textContent="สถานะคิวซิงก์ Main Data: ยังไม่ได้รับข้อมูล";return;}
    const pending=Number(summary.pending||0),blocked=Number(summary.blocked||0),verified=Number(summary.verified||0);
    node.textContent="Main Data · ยืนยัน V/W/X แล้ว "+verified+" · รอซิงก์ "+pending+" · ต้องตรวจสอบ "+blocked;
    if(pending||blocked){
      const items=(summary.items||[]).slice(0,8).map(x=>{
        const label=(x.courseCode||x.courseId)+" ("+x.courseId+")";
        const reason=x.error==="sheet_status_sync_timeout"?"รอคำยืนยันจาก Google Sheets เกินเวลา":x.error;
        const due=Date.parse(x.nextAttemptAt);
        const retry=x.state==="pending"&&Number.isFinite(due)&&due>Date.now()
          ?" · ลองอีกครั้งได้ตั้งแต่ "+new Date(due).toLocaleTimeString("th-TH",{timeZone:"Asia/Bangkok",hour12:false})+" น. เวลาไทย":"";
        return label+(reason?" — "+reason:"")+(x.attempts?" · ลองแล้ว "+x.attempts+" ครั้ง":"")+
          (x.state==="blocked"?" · หยุดซิงก์อัตโนมัติ โปรดตรวจ V/W/X ใน 69/1-GR":retry);
      });
      if(items.length)node.textContent+=" · "+items.join(", ");
    }
    node.className="message "+(blocked?"error":pending?"":"ok");
  }
  async function serviceSheetQueue(force=false){
    if(!force&&(!Number(queueOverviewData?.sheetSync?.pending||0)||Date.now()<workerNextSheetCheck))return null;
    workerNextSheetCheck=Date.now()+60000;
    const summary=await AuditApi.retrySheetSync();
    if(queueOverviewData)queueOverviewData.sheetSync=summary;
    renderSheetSyncSummary(summary);return summary;
  }
  async function releaseStoppedLocalJob(jobId,resumeIntent=false){
    if(!workerStopResumeSupported)throw new Error("กรุณาอัปเดต Extension เป็น DL 0.13.44 เพื่อหยุดและกลับมาตรวจต่อ");
    const outcome=await AuditWorker.stop(jobId);
    if(outcome.restartRequired){
      workerReloading=true;workerRunning=false;clearTimeout(workerTimer);workerTimer=null;
      if(resumeIntent)sessionStorage.setItem(STOP_RELOAD_KEY,jobId);
      updateWorkerControls();setWorkerMessage("หยุดงานเดิมแล้ว · กำลังเชื่อมต่อเครื่องตรวจใหม่");
      setTimeout(()=>location.reload(),1800);
      return false;
    }
    if(outcome.stopping){
      setWorkerMessage("กำลังปล่อยแท็บตรวจของงานที่หยุด · ยังไม่รับงานใหม่");
      return false;
    }
    return true;
  }
  async function resumeLocalStoppedJob(state,central,epoch){
    const jobId=state.job.jobId;
    if(!workerResumeRequested){stopWorker("หยุดงานเดิมแล้ว · กดเปิดเครื่องตรวจเพื่อทำคิวต่อ");return;}
    if(central.resumable){
      const resumed=await AuditApi.resumeStoppedJob(jobId);
      if(!resumed?.resumed&&resumed?.reason!=="course_not_available")throw new Error("ยังไม่ยืนยันการคืนงานเข้าคิว");
      setWorkerMessage(resumed?.reason==="course_not_available"?"รายวิชาไม่อยู่ในบัญชีปัจจุบัน · ทำคิวที่เหลือต่อ":"คืนงานที่หยุดไว้เข้าคิวแล้ว · เริ่มตรวจใหม่ตั้งแต่ต้น");
    }
    if(epoch!==workerEpoch||workerCancelling||!workerRunning)return;
    await AuditWorker.acknowledge(jobId,false);
    workerObserved=null;workerClaimed=null;workerResumeRequested=false;workerRetry=null;
    scheduleWorker(0);void loadQueueOverview().catch(()=>{});
  }
  async function runWorkerStep(){
    if(!workerRunning||workerStepBusy||workerStarting||workerResetting)return;
    if(workerRetry&&workerRetry.nextAt>Date.now()){scheduleWorker();return;}
    const epoch=workerEpoch;
    workerStepBusy=true;updateWorkerControls();
    try{
      const state=await refreshWorkerStatus();
      if(epoch!==workerEpoch||workerCancelling||!workerRunning)return;
      // Confirm exact central job state even after refresh / reconnect, before
      // submitting or acknowledging a result. Never discard a completed run.
      if(state?.job?.jobId&&["running","starting","result_ready","stopping","paused"].includes(state.status)){
        const jobId=state.job.jobId;
        const central=await AuditApi.workerJobState(jobId);
        if(epoch!==workerEpoch||workerCancelling||!workerRunning)return;
        if(central.cancelled||central.status==="cancelled"){
          cancelledWorkerJobs.add(jobId);workerClaimed=null;
          if(workerStopRequested){stopWorker("หยุดแล้ว · งานเดิมถูกยกเลิกในระบบกลาง");return;}
          if(!workerStopResumeSupported){
            if(state.status==="result_ready"){await AuditWorker.acknowledge(jobId,false);workerObserved=null;}
            stopWorker("งานเดิมถูกยกเลิกแล้ว · กรุณาอัปเดต DL 0.13.44 เพื่อหยุดและตรวจต่อ","error");return;
          }
          if(state.status!=="paused"){
            const released=await releaseStoppedLocalJob(jobId,workerResumeRequested);
            if(!released){if(workerRunning)scheduleWorker(2500);return;}
          }
          if(epoch!==workerEpoch||workerCancelling||!workerRunning)return;
          await resumeLocalStoppedJob(state,central,epoch);
          return;
        }
        if(state.status==="paused"||state.status==="stopping"){
          stopWorker("งานที่หยุดยังไม่ยืนยันสถานะยกเลิกในระบบกลาง","error");return;
        }
      }
      if(workerResumeRequested&&state?.status==="idle"&&workerStopResumeSupported){
        const stopped=await AuditApi.stoppedWorkerJobs();
        if(epoch!==workerEpoch||workerCancelling||!workerRunning)return;
        // Explicit Start is the only action that returns a paused job to queue.
        for(const old of stopped.jobs||[]){
          if(epoch!==workerEpoch||workerCancelling||!workerRunning)return;
          const resumed=await AuditApi.resumeStoppedJob(old.jobId);
          if(!resumed?.resumed&&resumed?.reason!=="course_not_available")throw new Error("ยังไม่ยืนยันการคืนงานเข้าคิว");
        }
      }
      workerResumeRequested=false;
      if(workerClaimed&&(state?.status==="running"||state?.status==="starting"||state?.status==="result_ready")&&state.job?.jobId===workerClaimed.job_id)workerClaimed=null;
      if(workerRetry&&(state?.status!=="result_ready"||state.job?.jobId!==workerRetry.jobId)){
        stopWorker("ผลตรวจที่รอส่งซ้ำเปลี่ยนสถานะ · หยุดไว้เพื่อป้องกันการรับงานใหม่โดยไม่ยืนยันผล","error");return;
      }
      if(state?.status==="running"||state?.status==="starting"){
        const progress=state.progress?.label?` · ${state.progress.label}`:"";
        const completed=Number(state.progress?.current??state.progress?.completed??state.progress?.completedItems);
        const total=Number(state.progress?.total??state.progress?.totalItems??state.progress?.elementTotal);
        const hasElementProgress=Number.isFinite(completed)&&Number.isFinite(total)&&total>0;
        const value=hasElementProgress?(completed/total)*100:0;
        const detail=hasElementProgress?`ตรวจแล้ว ${Math.min(completed,total).toLocaleString(locale())} / ${total.toLocaleString(locale())} องค์ประกอบ`:"กำลังเตรียมข้อมูล";
        setWorkerProgress(value,`กำลังตรวจ ${state.job?.courseCode||state.job?.courseId||"รายวิชา"}${progress}`,true,detail,hasElementProgress);
        setWorkerMessage(`กำลังตรวจ ${state.job?.courseCode||state.job?.courseId||"รายวิชา"}${progress} · เปิดหน้า Dashboard และ Chrome ไว้เพื่อส่งผลและเดินคิวอัตโนมัติ`);
        scheduleWorker();return;
      }
      if(state?.status==="result_ready"){
        if(!state.job?.jobId||!state.result)throw new Error("ผลจาก Extension ไม่มีรหัสงานหรือข้อมูลผลตรวจ");
        if(String(state.result.group||"").toUpperCase()!=="GR")throw new Error("ขอบเขตงานนี้ไม่อนุญาตให้ส่งผลนอกกลุ่ม GR");
        if(workerStopRequested&&workerRetry){stopWorker("หยุดแล้ว · ผลเดิมยังรอส่งใน Extension");return;}
        setWorkerMessage(workerRetry?`กำลังส่งผลเดิมซ้ำครั้งที่ ${workerRetry.attempts} และยืนยัน Main Data…`:"กำลังส่งผลตรวจและยืนยันข้อมูลใน Main Data…");
        let submission;
        if(epoch!==workerEpoch||workerCancelling||!workerRunning)return;
        workerSubmitting=true;updateWorkerControls();
        try{submission=await AuditApi.submitResult(state.job.jobId,state.result);}
        catch(error){
          if(String(error?.message)==="job_cancelled"){cancelledWorkerJobs.add(state.job.jobId);if(workerStopResumeSupported)await releaseStoppedLocalJob(state.job.jobId,false);else await AuditWorker.acknowledge(state.job.jobId,false);workerObserved=null;stopWorker("หยุดงานแล้ว · ไม่ส่งผลเข้าระบบกลาง");void loadQueueOverview().catch(()=>{});return;}
          if(OOEAuth.isSessionError(error))throw error;
          handlePendingSubmission(state,error,false);return;
        }finally{workerSubmitting=false;updateWorkerControls();}
        if(epoch!==workerEpoch||workerCancelling||!workerRunning)return;
        if(!submission?.runId){handlePendingSubmission(state,new Error("ยังไม่ได้รับการยืนยัน Run ID จากระบบกลาง"),false);return;}
        const sync=submission.sheetSync;
        const verified=sync?.ok===true&&sync?.verified===true&&sync?.liveSheetVerified===true;
        const skipped=sync?.skipped===true&&sync?.reason==="result_not_published";
        const deferred=sync?.durable===true&&sync?.queued===true&&sync?.runId===submission.runId;
        if(!verified&&!skipped&&!deferred){
          handlePendingSubmission(state,new Error(sync?.error||(sync?.configured===false?"ยังไม่ได้ตั้งค่า webhook":"รอยืนยันการซิงก์")),true);return;
        }
        // Release only a stored result with verified mirror, explicit skip,
        // or a durable server-side sync record for the exact saved run.
        try{await AuditWorker.acknowledge(state.job.jobId,true);}
        catch(error){
          const current=await refreshWorkerStatus().catch(()=>null);
          if(current?.status!=="idle"){workerRetry=null;setWorkerMessage("ระบบกลางเก็บผลแล้ว · กำลังรอ Extension ตอบรับอีกครั้ง","error");scheduleWorker(15000);return;}
        }
        workerRetry=null;workerObserved=null;updateWorkerControls();
        processedThisSession++;
        void Promise.allSettled([loadResults(),loadQueueOverview()]);
        setWorkerProgress(100,`ส่งผล ${state.job.courseCode||state.job.courseId} เข้าระบบกลางแล้ว`,true,"ตรวจครบทุกองค์ประกอบแล้ว");
        setWorkerMessage(`ส่งผล ${state.job.courseCode||state.job.courseId} เข้าระบบกลางแล้ว${deferred?" · เก็บงานรอซิงก์ Main Data ไว้ในระบบกลาง":""} · รอบนี้เสร็จ ${processedThisSession.toLocaleString(locale())} วิชา`);
        if(workerStopRequested){stopWorker("หยุดแล้วหลังส่งผลวิชาปัจจุบัน");return;}
      }
      if(workerStopRequested){stopWorker("หยุดแล้ว");return;}
      // Retry at most one due mirror in between audits, independent of the
      // next course. Never let a Sheet/network failure stop audit claims.
      try{await serviceSheetQueue();}catch(error){if(OOEAuth.isSessionError(error))throw error;}
      if(workerStopRequested){stopWorker("หยุดแล้ว");return;}
      if(epoch!==workerEpoch||workerCancelling||!workerRunning)return;
      const claimed=workerClaimed?{job:workerClaimed}:await AuditApi.claimJob();
      if(epoch!==workerEpoch||workerCancelling||!workerRunning){if(claimed.job)workerClaimed=claimed.job;return;}
      if(!claimed.job){
        await loadQueueOverview();
        if(Number(queueOverviewData?.outstanding||0)>0){setWorkerMessage("ยังมีงานค้างในคิว · รอเครื่องตรวจหรือสิทธิ์รับงานกลับคืน");scheduleWorker(15000);return;}
        let summary=queueOverviewData?.sheetSync;
        if(!summary)throw new Error("ยังไม่ได้รับสถานะคิวซิงก์จากระบบกลาง");
        if(Number(summary.pending||0)>0){
          if(Date.now()>=workerNextSheetCheck)summary=await serviceSheetQueue(true);
          if(Number(summary?.pending||0)>0){
            setWorkerProgress(100,"ตรวจรายวิชาครบตามคิว · กำลังตามซิงก์ Main Data",true,"เหลือ "+summary.pending+" รายการ");
            setWorkerMessage("คิวตรวจว่างแล้ว · รอซิงก์ Main Data "+summary.pending+" รายการ · ระบบจะลองต่ออัตโนมัติ");
            scheduleWorker(30000);return;
          }
        }
        if(Number(summary?.blocked||0)>0){stopWorker("คิวตรวจว่างแล้ว แต่มี "+summary.blocked+" รายการซิงก์ Main Data ที่ต้องตรวจสอบ","error");return;}
        stopWorker(`คิวว่าง · ไม่มีรายการรอซิงก์ Main Data · รอบนี้บันทึกผล ${processedThisSession.toLocaleString(locale())} วิชา`);return;
      }
      if(claimed.job.course?.course_group!=="GR")throw new Error("ขอบเขตงานนี้รับเฉพาะรายวิชา GR");
      workerClaimed=claimed.job;
      await AuditWorker.start(claimed.job);
      void loadQueueOverview().catch(()=>{});
      setWorkerProgress(0,`รับงาน ${claimed.job.course?.course_code||claimed.job.course_id} แล้ว`,true,"กำลังเปิดรายวิชาและอ่านองค์ประกอบ…",false);
      setWorkerMessage(`รับงาน ${claimed.job.course?.course_code||claimed.job.course_id} แล้ว · เริ่มตรวจอัตโนมัติ`);
      scheduleWorker();
    }catch(error){
      if(OOEAuth.isSessionError(error)){
        clearTimeout(workerTimer);workerTimer=null;
        setWorkerMessage("เซสชันหมดอายุ · กำลังขอสิทธิ์ใหม่จาก Google เพื่อทำคิวเดิมต่อ","error");
        const renewed=await OOEAuth.refreshCredential({interactive:!workerAuthPrompted}).catch(()=>false);
        workerAuthPrompted=true;
        if(renewed&&workerRunning&&!workerStopRequested){workerAuthPrompted=false;setWorkerMessage("ต่ออายุเซสชันแล้ว · กลับมาทำคิวเดิมต่อ");scheduleWorker(0);return;}
        if(workerStopRequested){stopWorker("หยุดตามคำสั่ง · ผลและคิวเดิมยังอยู่");return;}
        setWorkerMessage("เซสชันหมดอายุ · กำลังรอต่ออายุทุก 60 วินาที หาก Google ขอให้ยืนยันตัวตน กรุณาเข้าสู่ระบบ","error");scheduleWorker(60000);return;
      }
      if(workerStopRequested){stopWorker("หยุดแล้ว · คิวและผลเดิมยังอยู่");return;}
      setWorkerMessage((workerRetry?"กำลังรอเชื่อมต่อ Extension เพื่อส่งผลเดิม · ":"")+String(error.message||error),"error");scheduleWorker(15000);
    }finally{
      workerStepBusy=false;updateWorkerControls();
      if(workerRunning&&workerTimer===null)scheduleWorker();
    }
  }
  function stopWorker(message="หยุดรับงานใหม่แล้ว",type="ok"){
    workerRunning=false;workerStopRequested=false;workerRetry=null;clearTimeout(workerTimer);workerTimer=null;
    updateWorkerControls();setWorkerProgress(100,message,false);setWorkerMessage(message,type);
  }
  function requestWorkerStop(){
    if(!workerRunning)return;
    workerStopRequested=true;updateWorkerControls();
    if(workerRetry&&!workerStepBusy){stopWorker("หยุดแล้ว · ผลเดิมยังรอส่งใน Extension");return;}
    setWorkerMessage("รับคำสั่งแล้ว · จะหยุดหลังวิชาปัจจุบันหรือการส่งผลครั้งนี้เสร็จ");
  }
  async function cancelCurrentWorkerJob(){
    if(workerCancelling||workerSubmitting)return;
    const state=workerObserved;
    const jobId=state?.job?.jobId;
    if(!jobId||!["running","starting","result_ready"].includes(state.status))return;
    const label=state.job.courseCode||state.job.courseId||"รายวิชา";
    if(!workerStopResumeSupported){
      const ping=await AuditWorker.ping().catch(()=>null);
      workerStopResumeSupported=ping?.stopResumeSupported===true;
    }
    if(!workerStopResumeSupported){setWorkerMessage("กรุณาอัปเดต DL 0.13.44 ก่อนหยุดกลางคัน เพื่อไม่ให้เครื่องตรวจค้าง","error");return;}
    if(!confirm(uiText("หยุดการตรวจ "+label+" โดยไม่บันทึกผลรอบนี้? วิชานี้จะเริ่มตรวจใหม่เมื่อกดเปิดเครื่องตรวจ ผลเดิมและคิวอื่นไม่เปลี่ยนแปลง")))return;
    workerCancelling=true;
    workerEpoch++;
    workerRunning=false;workerStopRequested=false;workerRetry=null;
    clearTimeout(workerTimer);workerTimer=null;updateWorkerControls();
    try{
      const outcome=await AuditApi.stopRunningJob(jobId);
      if(!outcome?.cancelled||outcome.jobId!==jobId)throw new Error("ระบบกลางยังไม่ยืนยันการยกเลิก");
      cancelledWorkerJobs.add(jobId);workerClaimed=null;
      workerResumeRequested=false;
      const released=await releaseStoppedLocalJob(jobId,false);
      if(released){
        await refreshWorkerStatus().catch(()=>null);
        setWorkerProgress(0,"หยุดงาน "+label+" แล้ว",false);
        setWorkerMessage("หยุดงาน "+label+" แล้ว · ไม่บันทึกผลรอบนี้ · กดเปิดเครื่องตรวจเพื่อเริ่มใหม่");
      }else if(!workerReloading)setWorkerMessage("ยกเลิกผลในระบบกลางแล้ว · กำลังปล่อยงานเดิม · กดเปิดเครื่องตรวจเพื่อทำคิวต่อ");
      await loadQueueOverview();
    }catch(error){
      setWorkerMessage("พักการส่งผลแล้ว · ยังยืนยันการยกเลิกไม่ได้: "+String(error.message||error),"error");
    }finally{workerCancelling=false;updateWorkerControls();}
  }
  async function startWorker(){
    if(workerRunning||workerStepBusy||workerStarting||workerResetting||workerReloading)return;
    workerStarting=true;updateWorkerControls();
    try{
      const ping=await AuditWorker.ping();
      workerStopResumeSupported=ping?.stopResumeSupported===true;
      const enabled=await AuditWorker.enable();
      if(enabled?.granted===false)throw new Error("ยังไม่ได้อนุญาตให้ Extension เปิดผู้ให้บริการสื่อที่ต้องตรวจ");
      setWorkerMessage("กำลังซิงก์รายชื่อ GR ก่อนเปิดเครื่องตรวจ…");
      let roster;
      try{
        roster=await AuditApi.reconcileGr({mode:"auto"});
      }catch(error){
        throw new Error("ซิงก์รายชื่อ GR ไม่สำเร็จ · ตรวจสอบผ่านปุ่ม “ซิงก์รายวิชา GR” ก่อนเริ่มตรวจ · "+(error.message||String(error)));
      }
      if(roster.addedCount||roster.retiredCount||roster.updatedCount){
        await Promise.allSettled([loadResults(),loadQueueOverview(),loadCourseCatalog()]);
      }
      workerRunning=true;workerResumeRequested=true;workerStopRequested=false;workerRetry=null;workerNextSheetCheck=0;workerAuthPrompted=false;processedThisSession=0;
      setWorkerProgress(0,"กำลังตรวจสอบ Extension และอ่านคิวกลาง",true,"กำลังเตรียมเครื่องตรวจ…",false);
      $("workerStatus").textContent=`Extension ${ping.version||""} พร้อมใช้งาน`;
      setWorkerMessage("ซิงก์รายชื่อ GR แล้ว "+roster.count+" วิชา · กำลังอ่านคิวกลาง");
    }catch(error){stopWorker(error.message||String(error),"error");}
    finally{workerStarting=false;updateWorkerControls();if(workerRunning)scheduleWorker(0);}
  }

  async function resetWorkerPanel(){
    if(workerStepBusy||workerStarting||workerResetting)return;
    workerResetting=true;workerRunning=false;workerStopRequested=false;workerRetry=null;clearTimeout(workerTimer);workerTimer=null;processedThisSession=0;
    updateWorkerControls();
    setWorkerProgress(0,"รีเซ็ตหน้าเว็บตรวจแล้ว",false);
    setWorkerMessage("กำลังเชื่อมต่อ Extension และโหลดสถานะคิวใหม่");
    try{
      await Promise.all([loadResults(),loadQueueOverview()]);
      await refreshWorkerStatus();
      setWorkerMessage("Reset เว็บตรวจเรียบร้อย · คิวและผลตรวจเดิมยังอยู่ครบ");
    }catch(error){
      setWorkerMessage(`Reset หน้าเว็บแล้ว แต่เชื่อมต่อสถานะล่าสุดไม่สำเร็จ: ${error.message||error}`,"error");
    }finally{workerResetting=false;updateWorkerControls();}
  }

  let queueOverviewData=null,courseCatalog=[];
  // Course Profile is the stable cross-system identity used by the Sheet and
  // by the audit payload. Prefer it over an incidental Moodle URL/id.
  const catalogKey=value=>AuditBridge.identityKeys(value).find(key=>key.startsWith("profile:"))||AuditBridge.identityKeys(value)[0]||"";
  const catalogCourseId=url=>{try{return new URL(String(url||"")).searchParams.get("id")||"";}catch(_){return "";}};
  const soloSpecialInstructor=row=>{
    const type=String(row.teacherType||"").replace(/\s+/g," ").trim();
    const declared=Number(String(row.teacherCount||"").replace(/,/g,""));
    const count=Number.isFinite(declared)&&declared>0?declared:String(row.instructors||"").split(/[,;|\n]+/).map(value=>value.trim()).filter(Boolean).length;
    return count===1&&/^อาจารย์พิเศษ(?:\s*\([^)]*\))?$/.test(type);
  };
  const courseFromCatalogRow=row=>({
    group:String(row.group||"").trim().toUpperCase(),courseCode:String(row.courseCode||"").trim().toUpperCase(),
    courseProfile:String(row.courseProfile||"").trim(),courseId:catalogCourseId(row.courseLink),courseUrl:String(row.courseLink||"").trim(),
    teacherType:String(row.teacherType||"").trim(),teacherCount:String(row.teacherCount||"").trim(),instructors:String(row.instructors||"").trim()
  });
  let catalogLoading=false, catalogError="", queueBusy=false;
  const coursePickerLabel=course=>[course.courseCode,course.courseProfile,course.courseTitle,"ID "+course.courseId].filter(Boolean).join(" · ");
  function normalizeSearch(value){return String(value??"").normalize("NFKC").toLowerCase().trim();}
  function parsePublishedCatalog(csv){
    const rows=AuditBridge.parseCSV(csv);
    if(!rows.length||!["group","courseCode","courseProfile","courseName","courseLink"].every(key=>Object.prototype.hasOwnProperty.call(rows[0],key)))throw new Error("รูปแบบบัญชีรายวิชา GRGS_Public ไม่ถูกต้อง");
    const unique=new Map();
    for(const row of rows){
      const group=String(row.group||"").trim().toUpperCase();
      if(!["GR","GS"].includes(group))continue;
      const course={...courseFromCatalogRow(row),courseTitle:String(row.courseName||"").trim()};
      if(group==="GR"&&(!/^\d+$/.test(course.courseId)||!/^691GR-/.test(course.courseProfile)))throw new Error("พบข้อมูล GR ที่ไม่มี Course ID หรือ Course Profile ที่ถูกต้อง");
      const key=group==="GR"?"GR:"+course.courseId:"GS:"+catalogKey(course);
      if(group==="GR"&&unique.has(key))throw new Error("พบ Course ID ซ้ำในบัญชี GR");
      if(course.courseId||group==="GS")unique.set(key,course);
    }
    const gr=[...unique.values()].filter(course=>course.group==="GR");
    if(!gr.length)throw new Error("ไม่พบรายวิชา GR ใน GRGS_Public");
    return [...unique.values()];
  }
  function matchingCourses(query){
    const terms=normalizeSearch(query).split(/\s+/).filter(Boolean);
    return courseCatalog.filter(course=>course.group==="GR"&&terms.every(term=>normalizeSearch([course.courseCode,course.courseTitle,course.courseProfile,course.courseId].join(" ")).includes(term)))
      .sort((a,b)=>a.courseCode.localeCompare(b.courseCode)||a.courseProfile.localeCompare(b.courseProfile)||a.courseId.localeCompare(b.courseId));
  }
  async function loadCourseCatalog(){
    if(catalogLoading)return;
    catalogLoading=true;catalogError="";populateCoursePicker();
    try{
      const response=await fetch(CATALOG_URL+"&_="+Date.now(),{cache:"no-store"});
      if(!response.ok)throw new Error("HTTP "+response.status);
      courseCatalog=parsePublishedCatalog(await response.text());
    }catch(error){
      catalogError=String(error.message||error);
      throw error;
    }finally{catalogLoading=false;populateCoursePicker();}
  }
  function populateCoursePicker(){
    const select=$("queueCourseSelect"),search=$("queueCourseSearch"),note=$("queueCatalogStatus");
    if(!select||!search||!note)return;
    const old=select.value;
    const all=courseCatalog.filter(item=>item.group==="GR");
    const found=matchingCourses(search.value);
    select.innerHTML='<option value="">— เลือกรายวิชา —</option>'+found.map(course=>`<option value="${esc(course.courseId)}">${esc(coursePickerLabel(course))}</option>`).join("");
    if(found.some(item=>item.courseId===old))select.value=old;
    else if(found.length===1&&search.value.trim())select.value=found[0].courseId;
    note.textContent=catalogLoading?"กำลังโหลดบัญชีรายวิชา GR…":catalogError?"โหลดบัญชีรายวิชาไม่สำเร็จ: "+catalogError+(all.length?" (แสดงบัญชีที่โหลดไว้ก่อนหน้า)":""):all.length?`พบ ${found.length} จาก ${all.length} รายวิชา GR · เลือกวิชาจากรายการด้านล่าง`:"ยังไม่มีบัญชีรายวิชา กรุณากดโหลดรายชื่อใหม่";
    select.disabled=catalogLoading||queueBusy||!!catalogError||!found.length;
    if($("queueCatalogReload"))$("queueCatalogReload").disabled=catalogLoading||queueBusy;
    if($("queueCourseAdd"))$("queueCourseAdd").disabled=select.disabled||!select.value;
  }
  function selectedCourseFromPicker(){
    const id=String($("queueCourseSelect")?.value||"").trim();
    const course=courseCatalog.find(item=>item.group==="GR"&&item.courseId===id);
    if(catalogLoading||catalogError||!course)throw new Error("กรุณาเลือกหนึ่งรายวิชา GR จากรายการก่อนเพิ่มเข้าคิว");
    return course;
  }
  function currentCatalogRecords(){
    // The API already returns the canonical 160-course scope. Filtering a
    // second time in the browser can hide valid results when Moodle and the
    // Sheet use different identifiers for the same course.
    return records;
  }
  const jobLabel=kind=>({missing:"คิวรายวิชาที่ยังไม่มีผล",refresh:"คิวอัปเดตผล",retry:"คิวตรวจใหม่"}[kind]||"คิวตรวจ");
  const jobStatusLabel=status=>({queued:"รอเริ่มตรวจ",running:"กำลังตรวจ",completed:"ตรวจเสร็จ",failed:"ตรวจไม่สำเร็จ",cancelled:"ยกเลิก"}[status]||status||"ไม่ทราบสถานะ");
  function operationalTime(value){return auditTime(value);}
  function ensureOperationalViews(){
    const auditPanel=document.querySelector('[data-admin-panel="audit"]');
    const reportPanel=document.querySelector('[data-admin-panel="reports"]');
    const reportMenu=document.querySelector('[data-admin-view="reports"]');
    if(auditPanel&&!$("queueOverview")){
      const host=$("queueMessage");
      host.insertAdjacentHTML("afterend",`<section class="queue-overview" id="queueOverview" aria-live="polite"><div class="queue-orbit"><div class="queue-orbit-ring"><div><strong id="queueOutstanding">—</strong><span>งานคงเหลือ</span></div></div></div><div class="queue-summary-grid"><article class="queue-stat"><span>รอเริ่มตรวจ</span><strong id="queueQueued">—</strong></article><article class="queue-stat queue-stat-running"><span>กำลังตรวจ</span><strong id="queueRunning">—</strong></article><article class="queue-stat"><span>ตรวจเสร็จ</span><strong id="queueCompleted">—</strong></article><article class="queue-stat queue-stat-failed"><span>ตรวจไม่สำเร็จ</span><strong id="queueFailed">—</strong></article><div class="queue-now" id="queueNow"><span class="pulse-dot"></span><div><strong>กำลังอ่านสถานะคิวจากระบบกลาง…</strong><small>ข้อมูลนี้อัปเดตอัตโนมัติขณะเปิดหน้า</small></div></div></div><section class="queue-courses" aria-labelledby="queueCoursesTitle"><div class="queue-courses-head"><h3 id="queueCoursesTitle">รายวิชาในคิวปัจจุบัน</h3><div class="queue-courses-actions"><span id="queueCourseCount">กำลังโหลด…</span><button class="queue-clear-all" id="queueClearAll" type="button" disabled>ล้างคิวทั้งหมด</button></div></div><div class="queue-course-list" id="queueCourseList"><div class="queue-course-empty">กำลังอ่านรายชื่อวิชา…</div></div></section></section>`);
    }
    if(reportMenu&&!document.querySelector('[data-admin-view="monitor"]')){
      reportMenu.insertAdjacentHTML("afterend",`<button class="drawer-link" type="button" data-admin-view="monitor"><span class="menu-icon">◉</span><span>ติดตามระบบ</span><small>คิว ข้อผิดพลาด และประวัติ</small></button>`);
    }
    if(reportPanel&&!document.querySelector('[data-admin-panel="monitor"]')){
      reportPanel.insertAdjacentHTML("afterend",`<section data-admin-panel="monitor" hidden><section class="admin-intro"><span class="section-icon indigo">◉</span><div><h2>ติดตามระบบ</h2><p>ดูงานที่กำลังทำ คิวคงเหลือ และเหตุขัดข้องล่าสุดจากระบบตรวจ</p></div></section><section class="monitor-board"><section class="panel"><div class="table-head"><div><h2>กิจกรรมล่าสุด</h2><p>แสดงคิวล่าสุดและสถานะที่เกิดขึ้นจริงจาก Supabase</p></div><button id="refreshMonitor" type="button">↻ อัปเดตสถานะ</button></div><div class="monitor-feed" id="monitorFeed"><div class="empty">กำลังโหลดสถานะระบบ…</div></div></section><aside class="panel"><h3>แนวทางเมื่อพบปัญหา</h3><p class="monitor-note">หากพบ “ตรวจไม่สำเร็จ” ให้เปิดรายงานข้อผิดพลาด ตรวจสาเหตุ แล้วเลือกสร้างคิว “ตรวจใหม่” เฉพาะรายวิชานั้น เพื่อลดการตรวจซ้ำที่ไม่จำเป็น</p></aside></section></section>`);
    }
    const extension=document.querySelector('[data-admin-panel="extension"]');
    const hero=document.querySelector(".extension-hero");
    if(extension&&hero&&!$("preflightCard")){
      hero.insertAdjacentHTML("afterend",`<section class="preflight-card" id="preflightCard"><span class="preflight-icon">✓</span><div><h3>ก่อนเริ่มตรวจ ต้องเข้าสู่ระบบให้พร้อม</h3><p>Extension จะอ่านข้อมูลได้ตามสิทธิ์ของบัญชีที่ล็อกอินในแต่ละระบบเท่านั้น หากยังไม่เข้าสู่ระบบ การตรวจอาจหยุดหรือบันทึกเป็น “ตรวจไม่สำเร็จ”</p></div><ul class="preflight-list"><li><label><input type="checkbox" data-preflight="d-learning"> <span><b>เข้าสู่ระบบ d-Learning แล้ว</b><br><small>เปิดรายวิชาที่ต้องตรวจได้ด้วยบัญชีปัจจุบัน · <em class="preflight-state">รอการยืนยัน</em></small></span></label></li><li><label><input type="checkbox" data-preflight="i-learning"> <span><b>เข้าสู่ระบบ i-Learning แล้ว</b><br><small>เปิดเนื้อหา/ทรัพยากร i-Learning ที่เกี่ยวข้องได้ · <em class="preflight-state">รอการยืนยัน</em></small></span></label></li><li><label><input type="checkbox" data-preflight="extension"> <span><b>ติดตั้ง Extension และตรวจพบใน Chrome แล้ว</b><br><small>กดปุ่ม “ตรวจหา Extension” ด้านบนเพื่อทดสอบ · <em class="preflight-state">รอการยืนยัน</em></small></span></label></li></ul></section>`);
      const saved=JSON.parse(localStorage.getItem("ooe-auditor-preflight")||"{}");
      document.querySelectorAll("[data-preflight]").forEach(input=>{input.checked=Boolean(saved[input.dataset.preflight]);input.addEventListener("change",()=>{const next=JSON.parse(localStorage.getItem("ooe-auditor-preflight")||"{}");next[input.dataset.preflight]=input.checked;localStorage.setItem("ooe-auditor-preflight",JSON.stringify(next));renderPreflight();});});
      renderPreflight();
    }
    document.querySelector('[data-admin-view="monitor"]')?.addEventListener("click",()=>showAdminView("monitor"));
    $("refreshMonitor")?.addEventListener("click",()=>loadQueueOverview().catch(error=>{$("monitorFeed").innerHTML=`<div class="empty">โหลดสถานะระบบไม่สำเร็จ: ${esc(error.message||error)}</div>`;}));
  }
  function renderPreflight(){
    document.querySelectorAll("[data-preflight]").forEach(input=>{const label=input.parentElement.querySelector(".preflight-state");if(label)label.textContent=input.checked?"ยืนยันแล้ว":"รอการยืนยัน";});
  }
  function renderQueueOverview(){
    if(!queueOverviewData||!$("queueOverview"))return;
    const overview=queueOverviewData;
    renderSheetSyncSummary(overview.sheetSync);
    $("queueOutstanding").textContent=Number(overview.outstanding||0).toLocaleString(locale());
    $("queueQueued").textContent=Number(overview.queued||0).toLocaleString(locale());
    $("queueRunning").textContent=Number(overview.running||0).toLocaleString(locale());
    $("queueCompleted").textContent=Number(overview.completed||0).toLocaleString(locale());
    $("queueFailed").textContent=Number(overview.failed||0).toLocaleString(locale());
    const current=overview.current;
    $("queueNow").innerHTML=current?`<span class="pulse-dot"></span><div><strong>กำลังตรวจ ${esc(current.courseCode||current.courseId)}</strong><small>${esc(current.courseTitle||jobLabel(current.kind))} · เริ่มเมื่อ ${esc(operationalTime(current.startedAt||current.createdAt))}</small></div>`:`<span class="pulse-dot" style="background:#94a7ba;box-shadow:none"></span><div><strong>${Number(overview.outstanding||0)?"มีงานรอเครื่องตรวจ":"ไม่มีงานรอในคิว"}</strong><small>อัปเดตล่าสุด ${esc(operationalTime(overview.generatedAt))}</small></div>`;
    const pending=Array.isArray(overview.pending)?overview.pending:[];
    if($("queueCourseCount"))$("queueCourseCount").textContent=`${pending.length.toLocaleString(locale())} รายวิชา`;
    const queuedCount=pending.filter(job=>job.status==="queued").length;
    if($("queueClearAll"))$("queueClearAll").disabled=queuedCount===0;
    if($("queueCourseList"))$("queueCourseList").innerHTML=pending.length?pending.map(job=>`<article class="queue-course-item"><div><strong>${esc(job.courseCode||job.courseId)}</strong><small>${esc([job.group,job.courseId].filter(Boolean).join(" · "))}</small></div><div><strong>${esc(job.courseTitle||"ไม่ทราบชื่อรายวิชา")}</strong><small>${esc(jobLabel(job.kind))} · ${esc(operationalTime(job.startedAt||job.createdAt))}</small></div><div class="queue-course-actions"><span class="queue-course-status ${esc(job.status)}">${esc(jobStatusLabel(job.status))}</span>${job.status==="queued"?`<button class="queue-remove-one" type="button" data-remove-queue-job="${esc(job.jobId)}">ลบจากคิว</button>`:'<span class="queue-running-note">จบวิชานี้ก่อนจึงลบได้</span>'}</div></article>`).join(""):'<div class="queue-course-empty">ไม่มีรายวิชาในคิวปัจจุบัน</div>';
    if($("monitorFeed")){
      const recent=overview.recent||[];
      $("monitorFeed").innerHTML=recent.length?recent.map(job=>`<article class="monitor-event ${esc(job.status)}"><span class="event-dot"></span><div><strong>${esc(job.courseCode||job.courseId)}</strong><div class="muted">${esc(job.courseTitle||jobLabel(job.kind))}${job.error?` · ${esc(job.error)}`:""}</div></div><small>${esc(jobStatusLabel(job.status))}<br>${esc(operationalTime(job.finishedAt||job.startedAt||job.createdAt))}</small></article>`).join(""):'<div class="empty">ยังไม่มีประวัติคิวตรวจ</div>';
    }
  }
  async function loadQueueOverview(){
    if(!AuditApi.enabled())return;
    queueOverviewData=await AuditApi.queueOverview();
    renderQueueOverview();
  }

  const queueRemovalMessage=error=>({queue_job_is_running:"วิชานี้เริ่มตรวจแล้ว จึงไม่สามารถลบกลางคันได้",queue_job_not_waiting:"รายการนี้ไม่ได้อยู่ในคิวรอแล้ว",queue_job_changed:"สถานะคิวเปลี่ยนไปแล้ว กรุณาลองใหม่",queue_job_not_found:"ไม่พบรายการคิวนี้"}[error?.message]||error?.message||String(error));
  async function removeQueueJob(jobId){
    const job=(queueOverviewData?.pending||[]).find(item=>item.jobId===jobId);if(!job)return;
    const label=job.courseCode||job.courseTitle||job.courseId;
    if(!window.confirm(uiText(`ลบ ${label} ออกจากคิวตรวจใช่หรือไม่?\nผลตรวจเดิมของรายวิชาจะไม่ถูกลบ`)))return;
    try{setQueueBusy(true,`กำลังลบ ${label} ออกจากคิว…`);await AuditApi.removeQueuedJob(jobId);setQueueMessage(`ลบ ${label} ออกจากคิวแล้ว`);await loadQueueOverview();}
    catch(error){setQueueMessage(queueRemovalMessage(error),"error");await loadQueueOverview().catch(()=>{});}
    finally{setQueueBusy(false);}
  }
  async function clearQueue(){
    const queued=(queueOverviewData?.pending||[]).filter(job=>job.status==="queued");if(!queued.length)return;
    if(!window.confirm(uiText(`ลบรายวิชาที่รอเริ่มตรวจทั้งหมด ${queued.length.toLocaleString(locale())} วิชาออกจากคิวใช่หรือไม่?\nผลตรวจเดิมและวิชาที่กำลังตรวจจะไม่ถูกลบ`)))return;
    try{setQueueBusy(true,"กำลังล้างคิวที่รอเริ่มตรวจ…");const result=await AuditApi.clearQueuedJobs();const running=Number(result.runningSkipped||0);setQueueMessage(`ล้างคิวแล้ว ${Number(result.cancelled||0).toLocaleString(locale())} วิชา${running?` · คงวิชาที่กำลังตรวจไว้ ${running.toLocaleString(locale())} วิชา`:""}`);await loadQueueOverview();}
    catch(error){setQueueMessage(queueRemovalMessage(error),"error");}
    finally{setQueueBusy(false);}
  }

  function setupExperience(){
    ensureOperationalViews();
    $("queueCourseList")?.addEventListener("click",event=>{const button=event.target.closest("[data-remove-queue-job]");if(button)removeQueueJob(button.dataset.removeQueueJob);});
    $("queueClearAll")?.addEventListener("click",clearQueue);
    const queueDescription=document.querySelector(".audit-command-center .command-title .muted");if(queueDescription)queueDescription.textContent="เลือกขอบเขตที่ต้องการ คิวปัจจุบันจะไม่เปลี่ยนจนกว่าจะกดสร้างคิวตรวจ";
    const contentKpi=$("content")?.previousElementSibling;if(contentKpi)contentKpi.textContent="ไม่ผ่านเกณฑ์";
    const reportHeader=document.querySelector('[data-admin-panel="reports"] table thead tr');
    if(reportHeader&&!reportHeader.querySelector(".queue-column"))reportHeader.insertAdjacentHTML("beforeend",'<th class="queue-column">คิวตรวจ</th>');
    const commandActions=document.querySelector(".command-actions");
    if(commandActions&&!document.getElementById("queueScope")){
      commandActions.insertAdjacentHTML("beforebegin",`<div class="queue-picker"><div><span class="queue-picker-label">เลือกชุดรายวิชาที่ต้องการตรวจ</span><small>สร้างคิวเฉพาะรายการที่เลือก โดยไม่กระทบรายวิชาอื่น</small></div><select id="queueScope" aria-label="ชุดรายวิชาที่ต้องการตรวจ"><option value="missing">รายวิชาที่ยังไม่มีผลตรวจ</option><option value="gr">เฉพาะรายวิชา GR</option><option value="failed">เฉพาะรายวิชาที่ตรวจไม่สำเร็จ</option><option value="retry">เฉพาะรายวิชาที่ต้องตรวจใหม่</option></select></div>`);
      const queueButton=$("queueMissing"),queueScope=$("queueScope");
      const labels={missing:"ตรวจวิชาที่ยังไม่มีผล",gr:"ตรวจเฉพาะรายวิชา GR",gs:"ตรวจเฉพาะรายวิชา GS",failed:"ตรวจวิชาที่ตรวจไม่สำเร็จ",retry:"ตรวจวิชาที่ต้องตรวจใหม่"};
      queueScope.addEventListener("change",()=>{queueButton.innerHTML=`<span>⌕</span> ${labels[queueScope.value]}`;});
    }
    if(commandActions&&!$("queueCourseSearch")){
      commandActions.insertAdjacentHTML("afterend",`<section class="course-queue-picker" aria-label="เลือกตรวจเฉพาะรายวิชา"><div><strong>เลือกตรวจเฉพาะรายวิชา</strong><p class="muted">ค้นหาด้วยรหัสวิชา ชื่อวิชา หรือ Course Profile แล้วเพิ่มเพียงวิชานั้นเข้าคิว</p></div><div class="course-queue-controls"><input id="queueCourseSearch" list="queueCourseOptions" type="search" autocomplete="off" placeholder="เช่น GEC10367 หรือชื่อรายวิชา"><datalist id="queueCourseOptions"></datalist><button id="queueCourseAdd" type="button">＋ เพิ่มเข้าคิว</button></div></section>`);
      populateCoursePicker();
    }
    const queueScope=$("queueScope"),courseScope=$("courseScope"),queueActionLabel=$("queueActionLabel");
    const syncQueueScope=()=>{if(!queueScope)return;const labels={course:"ตรวจเฉพาะรายวิชา",gr:"ตรวจรายวิชา GR"};if(courseScope)courseScope.hidden=queueScope.value!=="course";if(queueActionLabel)queueActionLabel.textContent=labels[queueScope.value]||labels.course;$("queueMissing").hidden=queueScope.value==="course";};
    queueScope?.addEventListener("change",syncQueueScope);syncQueueScope();
    if(queueScope&&!document.querySelector(".scope-segments")){const segments=document.createElement("div");segments.className="scope-segments";const labels={course:["รายวิชาเดียว","One course"],gr:["เฉพาะ GR","GR only"]};segments.innerHTML=Object.entries(labels).map(([value,label])=>`<button class="scope-segment" type="button" data-scope-value="${value}">${window.OOEI18n?.t(...label)||label[0]}</button>`).join("");queueScope.after(segments);const syncSegments=()=>segments.querySelectorAll("[data-scope-value]").forEach(button=>{const selected=button.dataset.scopeValue===queueScope.value;button.classList.toggle("active",selected);button.setAttribute("aria-pressed",String(selected));});segments.addEventListener("click",event=>{const button=event.target.closest("[data-scope-value]");if(!button)return;queueScope.value=button.dataset.scopeValue;queueScope.dispatchEvent(new Event("change"));syncSegments();});queueScope.addEventListener("change",syncSegments);window.addEventListener("ooe:languagechange",()=>{segments.querySelectorAll("[data-scope-value]").forEach(button=>button.textContent=window.OOEI18n.t(...labels[button.dataset.scopeValue]));});syncSegments();}
    $("queueCourseSearch")?.addEventListener("input",populateCoursePicker);
    $("queueCourseSelect")?.addEventListener("change",()=>{if($("queueCourseAdd"))$("queueCourseAdd").disabled=queueBusy||catalogLoading||!!catalogError||!$("queueCourseSelect").value;});
    $("queueCatalogReload")?.addEventListener("click",()=>loadCourseCatalog().catch(error=>setQueueMessage("โหลดบัญชีรายวิชาไม่สำเร็จ: "+String(error.message||error),"error")));
    populateCoursePicker();
    const fileInput=$("files"),fileDrop=$("fileDrop"),fileStatus=$("fileDropStatus");
    const showFiles=()=>{const count=fileInput?.files?.length||0;if(fileStatus)fileStatus.textContent=count?`เลือกแล้ว ${count.toLocaleString(locale())} ไฟล์ · ${[...fileInput.files].map(file=>file.name).join(", ")}`:"รองรับไฟล์ JSON หลายไฟล์พร้อมกัน";};
    fileInput?.addEventListener("change",showFiles);
    ["dragenter","dragover"].forEach(type=>fileDrop?.addEventListener(type,event=>{event.preventDefault();fileDrop.classList.add("dragover");}));
    ["dragleave","drop"].forEach(type=>fileDrop?.addEventListener(type,event=>{event.preventDefault();fileDrop.classList.remove("dragover");if(type==="drop"&&event.dataTransfer?.files?.length){fileInput.files=event.dataTransfer.files;showFiles();}}));
    const nav=document.querySelector(".topbar .nav");
    const theme=document.createElement("button");theme.type="button";theme.className="theme-toggle";
    const saved=localStorage.getItem("ooe-auditor-theme");
    const applyTheme=dark=>{document.documentElement.style.colorScheme=dark?"dark":"light";document.body.classList.toggle("theme-dark",dark);const label=window.OOEI18n?.t(dark?"โหมดสว่าง":"โหมดมืด",dark?"Light mode":"Dark mode")||(dark?"โหมดสว่าง":"โหมดมืด");theme.innerHTML=`<span class="theme-track"><span class="theme-track-icon">☀</span><span class="theme-track-icon dark">☾</span></span><span class="theme-label">${label}</span>`;};
    applyTheme(saved==="dark");theme.addEventListener("click",()=>{const dark=!document.body.classList.contains("theme-dark");localStorage.setItem("ooe-auditor-theme",dark?"dark":"light");applyTheme(dark);});window.addEventListener("ooe:languagechange",()=>applyTheme(document.body.classList.contains("theme-dark")));nav.prepend(theme);
    document.querySelector('[data-admin-view="audit"] .menu-icon').textContent="⌕";
    const queueIcon=document.querySelector(".audit-command-center .section-icon");if(queueIcon){queueIcon.classList.add("queue-radar");queueIcon.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 4v3m0 10v3M4 12h3m10 0h3" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>';}
    document.querySelector('[data-admin-view="reports"] .menu-icon').textContent="▤";
    document.querySelector('[data-admin-view="extension"] .menu-icon').textContent="⇩";
    const reportLink=document.querySelector('[data-admin-view="reports"]');
    if(reportLink){const labels=reportLink.querySelectorAll("span");if(labels[1])labels[1].textContent="ผลตรวจรายวิชา";const hint=reportLink.querySelector("small");if(hint)hint.textContent=isSuperAdmin()?"คะแนน หลักฐาน และสิ่งที่ต้องแก้":"สถานะ หลักฐาน และสิ่งที่ต้องแก้";}
    const hero=document.querySelector(".extension-hero");
    if(hero){
      const copy=hero.querySelector("p");if(copy)copy.textContent="เครื่องมือตรวจรายวิชาออนไลน์ ช่วยรวบรวมผลตรวจและหลักฐานให้ทีมงานนำไปติดตามต่อได้อย่างเป็นระบบ";
      // The release version and download link are supplied by audit-review.html; never overwrite them here.
      const downloads=hero.querySelector(".extension-downloads");if(downloads){const link=downloads.querySelector("a");if(link)link.removeAttribute("download");}
      const note=hero.querySelector(".small");if(note)note.textContent="ใช้รุ่น Dashboard เพื่อส่งผลตรวจและหลักฐานเข้าสู่ระบบกลาง แล้วติดตั้งตามคู่มือด้านล่าง";
      const comparison=document.querySelector(".extension-compare");if(comparison){comparison.classList.add("capability-grid");comparison.innerHTML=`<article class="panel edition-card"><span class="edition-icon">⌁</span><h3>ตรวจโครงสร้างรายวิชา</h3><p>อ่านการจัดครั้งเรียน เอกสาร และกิจกรรมตามเกณฑ์ที่กำหนด</p></article><article class="panel edition-card"><span class="edition-icon">▶</span><h3>ตรวจสื่อและกิจกรรม</h3><p>ตรวจวิดีโอ Podcast แบบทดสอบ และกิจกรรมท้ายบทพร้อมหลักฐาน</p></article><article class="panel edition-card"><span class="edition-icon">✓</span><h3>สรุปเพื่อดำเนินการ</h3><p>แสดงสถานะ หลักฐาน และสรุปสิ่งที่ผู้สอนต้องแก้ไขอย่างอ่านง่าย</p></article>`;}
      const check=document.createElement("button");check.type="button";check.className="extension-check";check.innerHTML="⌕ ตรวจหา Extension บน Chrome เครื่องนี้";hero.querySelector(".extension-status").append(check);
      check.addEventListener("click",async()=>{check.disabled=true;check.innerHTML='<span class="spinner"></span> กำลังตรวจสอบ…';try{const ping=await AuditWorker.ping();check.className="extension-check ok";check.textContent=`✓ พบ Extension เวอร์ชัน ${ping.version||"พร้อมใช้งาน"}`;const input=document.querySelector('[data-preflight="extension"]');if(input){input.checked=true;input.dispatchEvent(new Event("change"));}}catch(error){check.className="extension-check error";check.textContent="ไม่พบ Extension · ติดตั้งแล้วกดตรวจอีกครั้ง";}finally{check.disabled=false;}});
    }
  }

  function render(){
    if(!hasLoadedResults){showResultState(resultsState);return;}
    for(const id of ["pass","review","content","none","failed"]){const element=$(id);if(element)element.classList.remove("ooe-skeleton");}
    const query=$("search").value.trim().toLowerCase(),filter=$("filter").value,group=$("filterGroup")?.value||"";
    const catalogRecords=currentCatalogRecords();
    const scoped=catalogRecords.filter(record=>!group||String(record.group||"").toUpperCase()===group);
    const superAdmin=isSuperAdmin(),statusOf=record=>superAdmin?record.internalStatus:record.publicStatus;
    for(const status of AuditBridge.INTERNAL){const target=$(status==="needs_review"?"review":status==="has_content"?"content":status==="no_content"?"none":status==="audit_failed"?"failed":"pass");if(target)target.textContent=scoped.filter(record=>statusOf(record)===status).length.toLocaleString(locale());}
    const rows=scoped.filter(record=>(!filter||statusOf(record)===filter)&&(!query||[record.courseCode,record.courseProfile,record.courseTitle,record.courseId].join(" ").toLowerCase().includes(query))).sort((a,b)=>String(b.auditedAt||"").localeCompare(String(a.auditedAt||"")));
    const scopeLabel=group?` · ${group}`:"";
    const catalogTotal=group?courseCatalog.filter(course=>String(course.group||"").toUpperCase()===group).length:courseCatalog.length;
    $("count").textContent=catalogTotal?`${rows.length.toLocaleString(locale())} ผลตรวจ จาก ${catalogTotal.toLocaleString(locale())} รายวิชา${scopeLabel}`:`${rows.length.toLocaleString(locale())} รายการ${scopeLabel}`;
    const table=document.querySelector('[data-admin-panel="reports"] .report-results-table');
    table.classList.toggle("report-super",superAdmin);table.classList.toggle("report-standard",!superAdmin);
    const cols=superAdmin?'<col class="col-course"><col class="col-time"><col class="col-score"><col class="col-evidence"><col class="col-status"><col class="col-reason"><col class="col-decision"><col class="col-actions">':'<col class="col-course"><col class="col-time"><col class="col-evidence"><col class="col-status"><col class="col-actions">';
    table.querySelector("colgroup").innerHTML=cols;
    table.querySelector("thead").innerHTML=superAdmin?'<tr><th scope="col">รายวิชา</th><th scope="col">ตรวจล่าสุด</th><th scope="col">คะแนน</th><th scope="col">หลักฐาน</th><th scope="col">สถานะการตรวจ</th><th scope="col">เหตุผล</th><th scope="col">การตัดสิน</th><th scope="col">ดำเนินการ</th></tr>':'<tr><th scope="col">รายวิชา</th><th scope="col">ตรวจล่าสุด</th><th scope="col">หลักฐาน</th><th scope="col">ผลตรวจรายวิชา</th><th scope="col">ดำเนินการ</th></tr>';
    $("rows").innerHTML=rows.length?rows.map(record=>{
      const runId=esc(record.runId||"");
      const courseId=encodeURIComponent(record.courseId||"");
      const evidence=record.runId&&record.courseId?`<a class="evidence-link" href="audit-evidence.html?admin=1&amp;courseId=${courseId}" target="_blank" rel="noopener"><span aria-hidden="true">▣</span><span>ดูผลตรวจ</span><span aria-hidden="true">↗</span></a>`:'<span class="muted">—</span>';
      const decisions=record.criteriaMode==="legacy_12569"&&record.internalStatus==="needs_review"?(record.legacyReviewBlocked?'<span class="report-decision-note">ตรวจสอบโครงสร้าง / ตรวจซ้ำ</span>':`<a class="evidence-link" href="audit-evidence.html?admin=1&amp;courseId=${encodeURIComponent(record.courseId)}" target="_blank" rel="noopener">${record.legacyRecommendedStatus==="pass"||record.legacyRecommendedStatus==="has_content"?"บันทึกผลตามคะแนน":"ยืนยันหลักฐาน"}</a>`):record.scoreNeedsRefresh?'<span class="report-decision-note">ตรวจใหม่ก่อนตัดสิน</span>':record.internalStatus==="needs_review"?`<div class="actions report-decisions"><button data-run-id="${runId}" data-decision="pass">ผ่าน</button><button data-run-id="${runId}" data-decision="has_content">ไม่ผ่านเกณฑ์</button><button data-run-id="${runId}" data-decision="no_content">ไม่มีเนื้อหา</button></div>`:record.internalStatus==="audit_failed"?'<span class="report-decision-note">ตรวจสอบระบบหรือตรวจซ้ำ</span>':'<div class="report-decision-done"><span aria-hidden="true">✓</span><span>ตัดสินอัตโนมัติแล้ว</span></div>';
      const possible=Number.isFinite(Number(record.possibleScore))?Math.min(maxScore(record),Number(record.possibleScore)):null;
      const qualityWarning=record.qualityGate?.failures?.length?`ข้อควรระวังคุณภาพข้อมูล: ${record.qualityGate.failures.join(", ")}`:"";
      const reason=record.legacyRecommendedStatus==="pass"&&record.internalStatus==="needs_review"?"คะแนนถึงเกณฑ์ · รอบันทึกผล":record.legacyRecommendedStatus==="has_content"&&record.internalStatus==="needs_review"?"คะแนนไม่ถึงเกณฑ์ · รอบันทึกผล":record.scoreNeedsRefresh?"ผลรุ่นเดิมนับจำนวนหลักฐานเป็นคะแนน ต้องตรวจใหม่":reasonLabel(record.reason)||qualityWarning||"—";
      const requeue=record.courseId?`<button class="requeue-course" type="button" data-queue-course="${esc(record.courseId)}"><span aria-hidden="true">↻</span><span>ตรวจซ้ำ</span></button>`:'<span class="muted">—</span>';
      const evidenceCount=Number.isFinite(Number(record.evidenceCount))?Number(record.evidenceCount).toLocaleString(locale()):"—";
      const course=`<td class="report-course">${reportCourse(record)}</td><td class="report-audited">${reportTime(record.auditedAt)}</td>`;
      const proofs=`<td class="report-evidence-count"><strong>${evidenceCount}</strong></td>`;
      const actions=`<td class="report-action-cell"><div class="report-row-actions">${evidence}${requeue}</div></td>`;
      const outcome=record.publicStatus||record.internalStatus;
      const color=outcome==="has_content"&&record.publicStatus==="has_content"?"red":AuditBridge.COLORS[superAdmin?record.internalStatus:record.publicStatus]||"gray";
      if(!superAdmin)return `<tr class="result-row row-${esc(color)}">${course}${proofs}<td class="report-status">${reportBadge(record.publicStatus,true)}</td>${actions}</tr>`;
      const scores=`<div class="report-scores"><div><span>ยืนยัน</span><strong>${score(record.confirmedScore)} <small>/ ${score(maxScore(record))}</small></strong></div><div><span>อาจได้</span><strong>${record.scoreNeedsRefresh?'ตรวจใหม่':`${score(possible)} <small>/ ${score(maxScore(record))}</small>`}</strong></div><div><span>เกณฑ์ผ่าน</span><strong>${score(record.threshold)}</strong></div></div>`;
      const statuses=`<div class="report-statuses"><div><span class="report-status-label">ภายใน</span>${reportBadge(record.internalStatus)}</div><div><span class="report-status-label">เผยแพร่</span>${reportBadge(record.publicStatus,true)}</div></div>`;
      return `<tr class="result-row row-${esc(color)}">${course}<td class="report-score">${scores}</td>${proofs}<td class="report-status">${statuses}</td><td class="report-reason"><span title="${esc(record.reason||"")}">${esc(reason)}</span></td><td class="report-decision">${decisions}</td>${actions}</tr>`;
    }).join(""):`<tr><td colspan="${reportColumns(superAdmin)}" class="empty">ยังไม่มีผลตรวจที่นำเข้า</td></tr>`;
    if(!$("errorReport").hidden)renderErrorReport();
  }

  function failedRecords(){
    return currentCatalogRecords().filter(record=>record.internalStatus==="audit_failed").sort((left,right)=>String(right.auditedAt||"").localeCompare(String(left.auditedAt||"")));
  }
  function renderErrorReport(){
    const failed=failedRecords();
    $("errorReportList").innerHTML=failed.length?failed.map(record=>`<article class="error-log-item"><div class="error-log-meta">${badge("audit_failed")}<strong>${esc(record.courseCode||record.courseId||"ไม่ทราบรายวิชา")}</strong><span class="error-log-time">ตรวจเมื่อ ${esc(auditTime(record.auditedAt))}</span></div><p class="error-log-detail">${esc(errorDetail(record))}</p><div class="muted">รหัสงาน: ${esc(record.runId||"—")} · Extension: ${esc(record.auditorVersion||"—")}</div></article>`).join(""):'<div class="empty">ยังไม่มีรายวิชาที่ตรวจไม่สำเร็จ</div>';
  }
  function downloadErrorReport(){
    const header=["วันเวลาตรวจ","รหัสวิชา","กลุ่มรายวิชา","Course ID","สถานะ","รายละเอียดข้อผิดพลาด","รหัสงาน","เวอร์ชัน Extension"];
    const csv=[header,...failedRecords().map(record=>[record.auditedAt||"",record.courseCode||"",record.group||"",record.courseId||"",AuditBridge.LABELS[record.internalStatus]||record.internalStatus||"",errorDetail(record),record.runId||"",record.auditorVersion||""])]
      .map(row=>row.map(csvCell).join(",")).join("\r\n");
    const url=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));
    const link=document.createElement("a");link.href=url;link.download=`OOE-Auditor-Error-Report-${new Date().toISOString().slice(0,10)}.csv`;link.click();URL.revokeObjectURL(url);
    setMessage(`ดาวน์โหลดรายงานข้อผิดพลาด ${failedRecords().length.toLocaleString(locale())} รายการแล้ว`);
  }

  async function readFiles(files){
    const payloads=[];
    for(const file of files){
      const parsed=JSON.parse(await file.text());
      if(Array.isArray(parsed))payloads.push(...parsed);else payloads.push(parsed);
    }
    return payloads;
  }

  $("import").addEventListener("click",async()=>{
    try{
      const files=[...$("files").files];
      if(!files.length)throw new Error("กรุณาเลือกไฟล์ JSON จาก SPU Learning Auditor");
      const payloads=await readFiles(files);
      let uploaded=0;
      for(const payload of payloads){await AuditApi.uploadResult(payload);uploaded++;}
      $("files").value="";if($("fileDropStatus"))$("fileDropStatus").textContent="รองรับไฟล์ JSON หลายไฟล์พร้อมกัน";
      await loadResults(`นำเข้าและบันทึกฐานข้อมูลกลาง ${uploaded.toLocaleString(locale())} รายการแล้ว`);
    }catch(error){setMessage(error.message||String(error),"error");}
  });

  $("rows").addEventListener("click",async event=>{
    const requeue=event.target.closest("button[data-queue-course]");
    if(requeue){
      const originalLabel=requeue.textContent,courseId=requeue.dataset.queueCourse;
      try{
        requeue.disabled=true;requeue.textContent="กำลังเพิ่มคิว…";
        const criteriaMode=$("queueCriteriaMode")?.value||"current";
        const result=await AuditApi.queueCourse(courseId,criteriaMode,criteriaMode==="legacy_12569"?"1/2569":"");
        const reason={course_is_running:"กำลังตรวจอยู่",course_already_queued:"อยู่ในคิวแล้ว",course_not_available:"ไม่พบในบัญชีรายวิชา"}[result.reason]||result.reason||"อยู่ในคิวแล้ว";
        requeue.textContent=result.queued?"✓ เพิ่มเข้าคิวแล้ว":reason;
        requeue.classList.toggle("primary",Boolean(result.queued));
        requeue.title=result.queued?`เพิ่มรายวิชา ${courseId} เข้าคิวตรวจแล้ว`:reason;
        setQueueMessage(result.queued?`เพิ่ม ${courseId} เข้าคิวตรวจแล้ว`:`ยังไม่เพิ่มคิว: ${reason}`,result.queued?"ok":"error");
        await loadQueueOverview();if(workerRunning)scheduleWorker(0);
      }
      catch(error){requeue.textContent="ลองใหม่";requeue.title=error.message||String(error);setQueueMessage(error.message||String(error),"error");}
      finally{if(requeue.textContent==="กำลังเพิ่มคิว…")requeue.textContent=originalLabel;requeue.disabled=false;}
      return;
    }
    const button=event.target.closest("button[data-decision]");if(!button)return;
    const runId=button.dataset.runId,decision=button.dataset.decision;
    try{button.disabled=true;await AuditApi.decideResult(runId,decision);await loadResults(`บันทึกผล “${AuditBridge.LABELS[decision]}” ลงระบบกลางแล้ว`);}
    catch(error){button.disabled=false;setMessage(error.message||String(error),"error");}
  });

  $("export").addEventListener("click",()=>{
    const rows=records.map(AuditBridge.publishableRecord).filter(Boolean);
    const url=URL.createObjectURL(new Blob(["\uFEFF"+AuditBridge.toCSV(rows)],{type:"text/csv;charset=utf-8"}));
    const link=document.createElement("a");link.href=url;link.download=`OOE-Auditor-Public-${new Date().toISOString().slice(0,10)}.csv`;link.click();URL.revokeObjectURL(url);
    setMessage(`ส่งออกข้อมูลสาธารณะ ${rows.length.toLocaleString(locale())} รายการแล้ว โดยไม่มีสถานะสีส้มและสีเทา`);
  });

  $("reloadResults").addEventListener("click",()=>loadResults("โหลดผลล่าสุดจากระบบกลางแล้ว").catch(error=>setMessage(error.message||String(error),"error")));
  $("filter").addEventListener("change",render);$("filterGroup")?.addEventListener("change",render);$("search").addEventListener("input",render);render();
  $("openErrorReport").addEventListener("click",()=>{$("errorReport").hidden=false;renderErrorReport();$("errorReport").scrollIntoView({behavior:"smooth",block:"start"});});
  $("closeErrorReport").addEventListener("click",()=>{$("errorReport").hidden=true;});
  $("downloadErrorReport").addEventListener("click",downloadErrorReport);
  $("queueMissing").addEventListener("click",async()=>{
    try{const scope=$("queueScope")?.value||"course";if(scope!=="gr")return;if(!confirm(uiText("ยืนยันสร้างคิวตรวจรายวิชา GR ทั้งชุดตามเกณฑ์ที่เลือกหรือไม่? หากต้องการตรวจเพียงวิชาเดียว ให้กลับไปเลือก รายวิชาเดียว")))return;const labels={gr:"รายวิชา GR"};const criteriaMode=$("queueCriteriaMode")?.value||"current";const semesterCode=criteriaMode==="legacy_12569"?"1/2569":"";setQueueBusy(true,`กำลังอ่านข้อมูลล่าสุดและสร้างคิว ${labels[scope]}…`);if(!AuditApi.enabled())throw new Error("ยังไม่ได้ตั้งค่า Backend API");const result=await AuditApi.queueSelected(scope,criteriaMode,semesterCode);setQueueMessage(`สร้างคิว${labels[scope]} ${Number(result.queued||0).toLocaleString(locale())} วิชา จากบัญชีปัจจุบัน ${Number(result.catalogCount||0).toLocaleString(locale())} วิชา${Number(result.retiredCount||0)?` · ไม่นับรายวิชาที่นำออก ${Number(result.retiredCount)} วิชา`:""} · ${criteriaMode==="legacy_12569"?"เกณฑ์ผ่อนปรน 1/2569":"เกณฑ์ปกติ"}`);await loadQueueOverview();if(workerRunning)scheduleWorker(0);}
    catch(error){setQueueMessage(error.message||String(error),"error");}finally{setQueueBusy(false);}
  });
  $("queueCourseAdd")?.addEventListener("click",async()=>{
    try{
      const course=selectedCourseFromPicker();
      setQueueBusy(true,`กำลังเพิ่ม ${course.courseCode||course.courseId} เข้าคิวตรวจ…`);
      if(!AuditApi.enabled())throw new Error("ยังไม่ได้ตั้งค่า Backend API");
      const criteriaMode=$("queueCriteriaMode")?.value||"current";
      const result=await AuditApi.queueCourse(course.courseId,criteriaMode,criteriaMode==="legacy_12569"?"1/2569":"");
      setQueueMessage(result.queued?`เพิ่ม ${course.courseCode||course.courseId} เข้าคิวตรวจแล้ว`:`ยังไม่เพิ่มคิว: ${result.reason||"รายวิชานี้กำลังอยู่ในคิว"}`);
      if(result.queued){$("queueCourseSearch").value="";$("queueCourseSelect").value="";populateCoursePicker();}
      await loadQueueOverview();if(workerRunning)scheduleWorker(0);
    }catch(error){setQueueMessage(error.message||String(error),"error");}
    finally{setQueueBusy(false);}
  });
  $("refreshAll").addEventListener("click",async()=>{
    try{setQueueBusy(true,"กำลังสร้างคิวอัปเดตผลตรวจทั้งหมด…");if(!AuditApi.enabled())throw new Error("ยังไม่ได้ตั้งค่า Backend API");const result=await AuditApi.refreshAll();setQueueMessage(`สร้างชุดอัปเดต ${Number(result.total||0).toLocaleString(locale())} วิชา · รหัสชุด ${result.batchId}`);await loadQueueOverview();if(workerRunning)scheduleWorker(0);}
    catch(error){setQueueMessage(error.message||String(error),"error");}finally{setQueueBusy(false);}
  });
  $("workerStart").addEventListener("click",startWorker);
  $("workerStop").addEventListener("click",requestWorkerStop);
  $("workerCancelCurrent")?.addEventListener("click",cancelCurrentWorkerJob);
  $("workerReset").addEventListener("click",resetWorkerPanel);
  $("accessForm").addEventListener("submit",async event=>{
    event.preventDefault();
    try{
      const email=$("adminEmail").value.trim().toLowerCase();
      const displayName=$("adminName").value.trim(),role=$("adminRole").value;
      if(role==="owner"&&email!==window.OOEReviewer?.email&&!confirm(uiText(`ยืนยันโอนสิทธิ์ Owner ให้ ${email}\nบัญชีของคุณจะเปลี่ยนเป็น Super Admin`)))return;
      const result=await AuditApi.saveAccessUser(email,displayName,role);
      if(result.ownerTransferred)window.OOEReviewer.role="super_admin";
      $("adminRole").disabled=false;resetAccessForm();
      await loadAccessUsers();
      setAccessMessage(result.ownerTransferred?`โอนสิทธิ์ Owner ให้ ${email} แล้ว`:`บันทึกข้อมูลและสิทธิ์ของ ${email} แล้ว`);
    }catch(error){setAccessMessage(error.message||String(error),"error");}
  });
  $("accessList").addEventListener("click",async event=>{
    const edit=event.target.closest("button[data-access-edit]");if(edit){editAccessUser(edit.dataset.accessEdit);return;}
    const button=event.target.closest("button[data-access-email]");if(!button)return;
    const email=button.dataset.accessEmail,active=button.dataset.accessActive==="true";
    try{button.disabled=true;await AuditApi.setAccessUserStatus(email,active);await loadAccessUsers();setAccessMessage(`${active?"เปิด":"ปิด"}สิทธิ์ ${email} แล้ว`);}
    catch(error){button.disabled=false;setAccessMessage(error.message||String(error),"error");}
  });
  $("accessCancel").addEventListener("click",()=>{$("adminRole").disabled=false;resetAccessForm();});
  $("menuToggle").addEventListener("click",openMenu);$("menuClose").addEventListener("click",closeMenu);$("adminScrim").addEventListener("click",closeMenu);
  document.querySelectorAll("[data-admin-view]").forEach(button=>button.addEventListener("click",()=>showAdminView(button.dataset.adminView)));
  window.addEventListener("ooe:languagechange",()=>{if(hasLoadedResults)render();if(queueOverviewData)renderQueueOverview();if(!$("errorModal")?.hidden)renderErrorReport();});
  setupExperience();
  setupReportRefresh();
  setupReportAccess();
  refreshWorkerStatus().then(state=>{
    const intent=sessionStorage.getItem(STOP_RELOAD_KEY);
    if(intent){
      sessionStorage.removeItem(STOP_RELOAD_KEY);
      if(state?.status==="paused"&&state.job?.jobId===intent)void startWorker();
    }
  }).catch(()=>{});
  setupAccessManagement();
  loadResults().catch(error=>setMessage(`โหลดผลจากระบบกลางไม่สำเร็จ: ${error.message||error}`,"error"));
  loadQueueOverview().catch(()=>{});
  setInterval(()=>loadQueueOverview().catch(()=>{}),15000);
})();




