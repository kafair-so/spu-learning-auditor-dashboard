(() => {
  const clean = value => String(value || "").replace(/\u00a0/g," ").trim();
  const compact = value => clean(value).replace(/^(?:(?:นาย|นางสาว|นาง|น\.ส\.|อาจารย์|ผศ\.|รศ\.|ศ\.|ดร\.|อ\.|Mr\.?|Mrs\.?|Ms\.?|Dr\.?|Prof\.?)\s*)+/i,"").replace(/[^\p{L}\p{M}]/gu,"").toLowerCase();
  const teacher = /(?:^|\n)\s*(?:ข้อมูล(?:และแนะนำ)?ผู้สอน|แนะนำ(?:อาจารย์|ผู้สอน)|(?:รายชื่อ)?อาจารย์ผู้สอน|ผู้สอน(?:\s*[:：]|$)|instructor(?:s|\s+information)?(?:\s*[:：]|\s*$)|lecturer(?:s)?(?:\s*[:：]|\s*$)|teacher(?:\s*[:：]|\s*$)|line\s+group\s+qr\s+code\s+and\s+instructors)/im;
  const communication = /การติดต่อ(?:สื่อสาร)?|ช่องทาง(?:การ)?ติดต่อ|ติดต่อ(?:อาจารย์|ผู้สอน)|(?:^|\n)\s*(?:communication|contact(?: information| details| channels)?|office hours|line group)(?:\s*[:：]|\s*$)/im;
  const rolePrefix = /(?:^|\n)\s*(?:อาจารย์|อ\.|ผศ\.|รศ\.|ศ\.|ดร\.|Dr\.?|Prof\.?|Mr\.?|Mrs\.?|Ms\.?)\s*[\p{L}]/iu;
  const photoLabel = /รูป(?:ถ่าย)?(?:ของ)?\s*(?:อาจารย์|ผู้สอน)|ภาพ(?:ถ่าย)?(?:ของ)?\s*(?:อาจารย์|ผู้สอน)|(?:instructor|teacher|lecturer)\s+(?:photo|portrait)|(?:photo|portrait)\s+of\s+(?:the\s+)?(?:instructor|teacher|lecturer)/i;
  const qrText = /(?:qr\s*code|คิวอาร์|คิวอาโค้ด)/i;
  const namePattern = /(?:^|\n)\s*(?:SECTION\s+[A-Z]?\d+\s+)?((?:Ms\.?|Mrs\.?|Mr\.?|Dr\.?|Prof\.?)\s+[A-Z][a-zA-Z'-]{1,35}\s+[A-Z][a-zA-Z'-]{1,45})\b/gm;
  const unrelated = /\b(?:students?|classmates?|participants?|mascot|logo|avatar|sponsors?)\b|นักศึกษา|รายชื่อผู้เรียน|ผู้เข้าร่วม|โลโก้|ตราสัญลักษณ์/i;
  const unrelatedRole = /(?:^|\n)\s*(?:รายชื่อ(?:นักศึกษา|ผู้เรียน)|นักศึกษา\s*[:：]|students?\s*[:：]|classmates?\s*[:：]|participants?\s*[:：])/im;
  const nameLine = /^(?:[A-Z][a-z'’-]{1,34}(?: [A-Z][a-z'’-]{1,44}){1,2}|[ก-ฮเแโใไ][\p{Script=Thai}\p{M}]{1,30} [ก-ฮเแโใไ][\p{Script=Thai}\p{M}]{1,44})$/u;
  const nameNoise = /\b(?:course|contact|office|hours|online|welcome|about|line|learning|group|room|faculty|instructor|lecturer|study|university|email|section|announcement|department|teacher|introduction|general|communication|information|semester|moodle|policy)\b|รายวิชา|บทเรียน|ติดต่อ|อาจารย์|ผู้สอน|ห้องเรียน|มหาวิทยาลัย|คณะ|สาขา|นักศึกษา|โทรศัพท์|ภาคเรียน|สัปดาห์|เอกสาร|การสอน/i;
  function contextualNames(text){
    const prefixed=globalThis.SPUInstructorName?.extractInstructorNames(text)||[];
    const lines=text.split(/\r?\n/).map(line=>clean(line).replace(/^(?:(?:ชื่อ(?:ผู้สอน|อาจารย์)?|ผู้สอน|อาจารย์ผู้สอน|instructor|lecturer|teacher|name)\s*[:：]\s*|(?:อาจารย์|ผศ\.|รศ\.|ศ\.|ดร\.|อ\.|นาย|นางสาว|นาง)\s*)+/i,""));
    return [...new Set([...prefixed,...lines.filter(line=>nameLine.test(line)&&!nameNoise.test(line))])];

  }
  // Moodle heading labels are frequently authored as images with empty alt
  // text. The filename is a context hint only, not proof of an instructor,
  // contact or portrait. Never trust an arbitrary URL path as a heading.
  function visualContactHeading(image){
    const candidates=[image.label,image.node?.currentSrc,image.node?.src,image.sourceUrl].filter(Boolean);
    return candidates.some(value=>{
      let label=String(value).split(/[?#]/)[0].split("/").at(-1)||"";
      try{label=decodeURIComponent(label);}catch{}
      label=label.replace(/\.(?:png|jpe?g|webp|gif|svg)$/i,"").replace(/[_-]+/g," ").trim();
      return /^(?:การติดต่อ(?:สื่อสาร)?|ช่องทาง(?:การ)?ติดต่อ(?:ผู้สอน|อาจารย์)?|ติดต่อ(?:ผู้สอน|อาจารย์)|communication|contact(?: information| details| channels)?|instructor contact|line group)(?:\s*\(\d+\))?$/i.test(label);
    });
  }
  const inlineInstructorRole=/(?:^|[\s:：])(?:อาจารย์|อ\.|ผศ\.|รศ\.|ศ\.|ดร\.|Dr\.?|Prof\.?)\s*[\p{L}]/iu;
  function localEvidence(r){
    const valid=(r.images||[]).filter(i=>i.candidate===true&&!unrelated.test(i.label||""));
    const names=contextualNames(r.text||"");
    const distinctNames=[...new Map(names.map(n=>[compact(n),n])).values()];
    const heading=valid.some(visualContactHeading);
    const role=inlineInstructorRole.test(r.text||"");
    const portraits=valid.filter(i=>i.face===true&&i.qr!==true);
    const contacts=valid.filter(i=>i.qr===true);
    return {heading,role,names:distinctNames,portraits,contacts,
      corroborated:distinctNames.length===1&&portraits.length===1&&contacts.length>0&&(heading||role||communication.test(r.text||""))};
  }
  function qrContact(raw){
    try{
      const u=new URL(raw);
      if(u.protocol==="mailto:")return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u.pathname);
      if(u.protocol==="tel:")return u.pathname.replace(/\D/g,"").length>=8;
      if(u.protocol!=="https:"||u.username||u.password)return false;
      if(u.hostname==="line.me")return /^\/(?:R\/)?(?:ti\/(?:p|g2|g)|nv)\/[^/]+/i.test(u.pathname);
      if(["lin.ee","m.me"].includes(u.hostname))return u.pathname.length>2;
      if(u.hostname==="teams.microsoft.com")return /^\/l\/(?:chat|meetup-join)\//i.test(u.pathname);
      return false;
    }catch{return false;}
  }
  const contactKinds = (text, links = []) => {
    const out = [];
    if (/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i.test(text)) out.push("อีเมล");
    if (/(?:line\s*id\s*(?:[:：]\s*|\s+)[@\w.-]{2,}|https?:\/\/(?:line\.me|lin\.ee)\/|ไลน์\s*[:：]\s*\S+)/i.test(text) || links.some(x=>/^https?:\/\/(?:line\.me|lin\.ee)\//i.test(x))) out.push("LINE");
    if (/(?:โทร(?:ศัพท์)?\.?|telephone|phone|mobile|มือถือ)\s*[:：]?\s*\+?[\d()\s-]{8,}/i.test(text)) out.push("โทรศัพท์");
    if (links.some(x=>/^https?:\/\/(?:www\.)?(?:facebook\.com|m\.me|teams\.microsoft\.com)\//i.test(x))) out.push("ช่องทางออนไลน์");
    return [...new Set(out)];
  };
  function evaluate(regions, expectedInstructor = "", scanMode = "dom_context") {
    const expected = String(expectedInstructor || "").split(/[,;/]|\s+และ\s+/).map(clean).filter(Boolean);
    const nameMatches = t => expected.filter(name=>compact(name).length>=5 && compact(t).includes(compact(name)));
    const contextualContact = text=>/(?:สถานที่ติดต่อ|ติดต่อ(?:อาจารย์|ผู้สอน)|อาจารย์(?:จะ|เข้า|ตอบ|ผู้สอน)|เวลาติดต่อ|instructor contact|office hours)/i.test(text);
    const rows=regions.map(r=>{
      const text=clean([r.text,r.ocrText].filter(Boolean).join("\n")), title=clean(r.title), images=(r.images||[]).filter(i=>i.candidate===true);
      const matched=nameMatches(text), explicit=!unrelated.test(title)&&(teacher.test(text)||teacher.test(title)||(contextualContact(text)&&contactKinds(text,r.links||[]).length>0));
      const local=localEvidence({...r,text,images});
      const comm=communication.test(text)||communication.test(title)||r.communication===true||local.heading;
      const named=local.names;
      return {...r,text,title,images,matched,explicit,comm,named,local,roleNamed:(rolePrefix.test(text)||local.role)&&named.length>0,contacts:contactKinds(text,r.links||[])};
    });
    const result={names:[],contactChannels:[],expectedInstructorMatches:[],hasIntroductionImage:false,hasInstructorPhoto:false,identityComplete:false,contactComplete:false,scanMode,reviewStatus:"incomplete_evidence",provenance:{names:[],photos:[],contacts:[],uncertain:[],rejected:[]}};
    let best=null;
    for(let k=0;k<rows.length;k++){
      const anchor=rows[k];
      if(unrelated.test(anchor.title)||unrelatedRole.test(anchor.text)||anchor.unrelated===true||!anchor.explicit&&!anchor.matched.length&&!anchor.comm&&!anchor.roleNamed)continue;
      // Only neighboring authored labels inside the same introductory section.
      // Never attach a name, portrait or social link elsewhere in the course.
      const eligible=r=>!unrelated.test(r.title)&&!unrelatedRole.test(r.text)&&r.unrelated!==true;
      // A fully corroborated same-label triad is stronger than neighboring
      // unrelated lesson labels. Do not merge their names or faces.
      const cluster=anchor.local.corroborated?[anchor]:rows.filter((r,j)=>eligible(r)&&r.section===anchor.section&&(j===k||Math.abs(j-k)<=4||anchor.blockKey&&r.blockKey===anchor.blockKey));
      const localNames=[...new Set(cluster.flatMap(r=>r.matched.length?r.matched:(r.explicit||r.roleNamed||r.comm)?r.named:[]).map(compact))];
      const uniqueExpected=expected.length===1&&cluster.some(r=>r.matched.length===1);
      if(!anchor.local.corroborated&&uniqueExpected&&localNames.length<=1){
        for(const r of rows){
          if(cluster.includes(r)||!eligible(r)||r.named.some(n=>compact(n)!==compact(expected[0])))continue;
          if(r.matched.length===1&&(r.banner||r.explicit||r.comm||r.roleNamed))cluster.push(r);
        }
      }
      const text=cluster.map(r=>r.text).join("\n"), matched=[...new Set(cluster.flatMap(r=>r.matched))];
      const contextual=anchor.explicit||anchor.comm||anchor.roleNamed||matched.length>0;
      const names=[...new Map([...matched,...(contextual?[...[...text.matchAll(namePattern)].map(m=>m[1]),...contextualNames(text)]:[])].map(n=>[compact(n),n])).values()];
      const ambiguous=names.length>1||expected.length>1&&matched.length!==1;
      const channels=[...new Set(cluster.flatMap(r=>r.contacts))];
      const images=cluster.flatMap(r=>r.images.map(i=>({...i,location:r.title||r.section})));
      if(images.some(i=>i.qr===true&&(i.sameImageContext||qrText.test(text)||contextualContact(text)||contextual&&names.length===1))&&!channels.includes("QR Code"))channels.push("QR Code");
      const portrait=images.find(i=>!unrelated.test(i.label||"")&&(i.qr!==true||i.sameImageContext===true)&&(i.face===true&&(i.sameImageContext||contextual&&!ambiguous&&names.length===1||!i.banner&&anchor.explicit&&channels.some(c=>c!=="QR Code"))||photoLabel.test(i.label||"")&&!i.faceRejected));
      const candidate=images.length>0;
      const contactHint=qrText.test(text);
      // QR text alone is not proof of a usable contact. A generic image is
      // not proof of a portrait. Keep actionable uncertainty for reviewer.
      const nameWaived=names.length===0&&Boolean(portrait)&&channels.some(c=>c!=="QR Code")&&anchor.explicit&&!anchor.banner&&!anchor.ocrText&&!portrait?.banner;
      const complete=!ambiguous&&(names.length>0||nameWaived)&&channels.length>0&&Boolean(portrait);
      const uncertain=!complete&&((candidate&&(names.length>0||channels.length>0||contactHint||anchor.explicit))||(names.length>0&&channels.length>0));
      const weight=complete?100:(uncertain?10:0)+Number(candidate)+Number(names.length>0)+Number(channels.length>0);
      if(!best||weight>best.weight)best={weight,anchor,cluster,names,matched,channels,images,portrait,candidate,complete,uncertain,contactHint,nameWaived};
    }
    if(!best)return result;
    result.names=best.names;result.expectedInstructorMatches=best.matched;result.contactChannels=best.channels;
    result.hasIntroductionImage=best.candidate;result.hasInstructorPhoto=Boolean(best.portrait);
    result.identityComplete=best.names.length>0&&result.hasInstructorPhoto;result.contactComplete=best.channels.length>0;result.nameWaived=best.nameWaived===true;
    result.reviewStatus=best.complete?"evidence_found":best.uncertain?"uncertain_evidence":"incomplete_evidence";
    const location=best.anchor.title||best.anchor.section;
    result.provenance.names=best.names.map(name=>({location,sourceType:"authored_intro_text",evidenceText:name,decisionReason:"name_in_instructor_context"}));
    result.provenance.contacts=best.channels.map(channel=>({location,sourceType:"authored_intro_contact",evidenceText:channel,decisionReason:"contact_in_same_intro_context"}));
    if(best.portrait)result.provenance.photos=[{location:best.portrait.location,sourceUrl:best.portrait.node?.currentSrc||best.portrait.node?.src||"",faceSource:best.portrait.faceSource||"",sourceType:best.portrait.banner?"course_banner":"intro_image",decisionReason:best.portrait.face?"face_detected_in_contextual_image":"explicit_portrait_label"}];
    if(best.uncertain)result.provenance.uncertain=[{location,sourceType:"intro_candidate",evidenceText:"พบหลักฐานในบริบทข้อมูลผู้สอน: "+[best.candidate?"รูปประกอบ":null,best.names.length?"ชื่อ":null,best.channels.length?"ช่องทางติดต่อ":null,best.contactHint?"ข้อความ QR":null].filter(Boolean).join(" · "),decisionReason:"manual_verify_photo_name_contact"}];
    return result;
  }
  globalThis.SpuGrInstructorContext={evaluate,contactKinds,compact,qrContact,visualContactHeading,localEvidence};
  if(typeof chrome==="undefined"||!chrome.runtime?.onMessage||typeof document==="undefined")return;
  const within=(task,ms)=>Promise.race([Promise.resolve().then(task).catch(()=>null),new Promise(resolve=>setTimeout(()=>resolve(null),ms))]);
  function authoredRegions(){
    const root=document.querySelector("#region-main .course-content")||document.querySelector("#region-main");
    if(!root)return null;
    const sections=[...root.querySelectorAll("li.section, [id^='section-'], .course-section")].filter(el=>!el.parentElement?.closest("li.section, [id^='section-'], .course-section"));

    const found=[];
    for(const [idx,section] of sections.entries()){
      const title=clean(section.querySelector(".sectionname,.section-title,h2,h3")?.innerText||"");
      const explicitLater=/(?:week|session|ครั้งที่|สัปดาห์ที่)\s*(?:[2-9]|1[0-9])\b/i.test(title);
      // Search authored sections regardless of week; strict context is applied in evaluation.
      const nodes=[...section.querySelectorAll(".summary,.modtype_label,.modtype_textandmedia,.contentwithoutlink,.activity-description,[data-region='activity-description']")].filter(node=>{
        const activity=node.closest(".activity");
        return !activity||activity.matches(".modtype_label,.modtype_textandmedia,[data-modname='label'],[data-modname='textandmedia']");
      }).filter((node,i,arr)=>!arr.some(other=>other!==node&&other.contains(node)));
      for(const node of nodes){
        if(node.closest("[hidden],[aria-hidden='true'],.activity-hidden,.dimmed_text")||!node.getClientRects().length||getComputedStyle(node).visibility==="hidden")continue;
        const clone=node.cloneNode(true);
        clone.querySelectorAll("script,style,.activity-completion,[role='checkbox'],.accesshide,.sr-only,.userpicture,.avatar,.completion-info").forEach(e=>e.remove());
        for(const block of clone.querySelectorAll("br,p,div,li,tr,h1,h2,h3,h4,h5,h6"))block.before(document.createTextNode("\n"));
        const text=clean(node.innerText||clone.textContent||"").slice(0,6000);
        const links=[...node.querySelectorAll("a[href]")].map(a=>a.href).slice(0,20);
        const images=[...node.querySelectorAll("img")].filter(img=>{
          const label=clean([img.alt,img.title,img.getAttribute("aria-label")].join(" "));
          return !img.closest(".userpicture,.avatar,.activityiconcontainer,.completion-info,[role='checkbox'],nav,header,a[href*='/user/']")&&!/avatar|userpicture|activityicon|checkbox|completion|logo|badge|ไอคอน|โลโก้/i.test(label+" "+String(img.className)+" "+String(img.src||""))&&((img.naturalWidth>=40&&img.naturalHeight>=40)||(img.width>=40&&img.height>=40));
        }).slice(0,24).map(img=>({node:img,candidate:true,label:clean([img.alt,img.title,img.getAttribute("aria-label")].join(" ")),qr:false,face:false}));
        const previous=found.at(-1);
        const sectionKey=String(section.id||idx);
        const imageHeading=images.some(visualContactHeading);
        const starts=teacher.test(text)||communication.test(text)||teacher.test(title)||communication.test(title)||imageHeading;
        const blockKey=starts?sectionKey+":"+found.length:previous?.section===sectionKey?previous.blockKey:sectionKey+":"+found.length;
        if(text||images.length)found.push({section:sectionKey,title,text,links,images,blockKey,communication:imageHeading||starts&&communication.test(text+"\n"+title)||previous?.section===sectionKey&&previous?.blockKey===blockKey&&previous.communication});
      }
    }
    const header=document.querySelector("#page-header");
    const banners=[...document.querySelectorAll("#page-header .coursebanner,#page-header .course-banner,#page-header .courseimage,#page-header [data-region=course-image],#page-header [style*=background],#region-main .coursebanner,#region-main .course-banner,.course-content .summary [style*=background]")].slice(0,10);
    const excluded=".userpicture,.avatar,nav,.activityiconcontainer,[role=checkbox],a[href*='/user/']";
    for(const element of banners){
      if(element.closest(excluded)||unrelated.test(element.className||""))continue;
      const nodes=[...element.querySelectorAll("img")];
      if(element.matches("img"))nodes.unshift(element);
      const background=getComputedStyle(element).backgroundImage.match(/^url\(["']?(.+?)["']?\)$/);
      if(background){
        try{
          const url=new URL(background[1],location.href);
          if(url.origin===location.origin||url.protocol==="data:"||url.protocol==="blob:"){
            const image=new Image();image.src=url.href;nodes.push(image);
          }
        }catch{}
      }
      const images=nodes.filter(node=>!node.closest(excluded)&&!unrelated.test([node.alt,node.className,node.src].join(" "))).slice(0,3)
        .map(node=>({node,candidate:true,banner:true,label:clean(node.alt||element.getAttribute("aria-label"))}));
      if(images.length)found.push({section:"course-banner",title:clean(header?.querySelector("h1")?.innerText)||"Course banner",text:clean(element.innerText),links:[],images,banner:true});
    }
    return found.slice(0,250);
  }
  // All pixel processing stays inside the extension. A QR value is used only
  // for contact classification, never opened or written to logs.
  function localQr(node){
    if(typeof globalThis.jsQR!=="function")return {status:"unavailable",codes:[]};
    try{
      const w=node.naturalWidth||node.width,h=node.naturalHeight||node.height;
      if(!w||!h)return {status:"unavailable",codes:[]};
      const rects=[[0,0,w,h]];
      if(w/h>2.2)rects.push([0,0,Math.ceil(w*.55),h],[Math.floor(w*.45),0,Math.ceil(w*.55),h]);
      if(h/w>2.2)rects.push([0,0,w,Math.ceil(h*.55)],[0,Math.floor(h*.45),w,Math.ceil(h*.55)]);
      for(const [x,y,cw,ch] of rects){
        const ratio=Math.min(2,1200/Math.max(cw,ch));
        const canvas=document.createElement("canvas");
        canvas.width=Math.max(1,Math.round(cw*ratio));canvas.height=Math.max(1,Math.round(ch*ratio));
        const ctx=canvas.getContext("2d",{willReadFrequently:true});
        ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(node,x,y,cw,ch,0,0,canvas.width,canvas.height);
        const decoded=globalThis.jsQR(ctx.getImageData(0,0,canvas.width,canvas.height).data,canvas.width,canvas.height,{inversionAttempts:"attemptBoth"});
        if(decoded?.data)return {status:"complete",codes:[{rawValue:decoded.data}]};
      }
      return {status:"complete",codes:[]};
    }catch(error){return {status:"unavailable",codes:[],reason:error?.name==="SecurityError"?"qr_pixels_inaccessible":"qr_decode_error"};}
  }
  function preparedImage(node){
    try{
      const w=node.naturalWidth,h=node.naturalHeight;
      const ratio=Math.min(2,2000/Math.max(w,h));
      const canvas=document.createElement("canvas");
      canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));
      const ctx=canvas.getContext("2d",{willReadFrequently:true});
      ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(node,0,0,canvas.width,canvas.height);
      const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
      for(let i=0;i<pixels.data.length;i+=4){
        const gray=Math.round((pixels.data[i]*.299+pixels.data[i+1]*.587+pixels.data[i+2]*.114-128)*1.18+128);
        pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=Math.max(0,Math.min(255,gray));
      }
      ctx.putImageData(pixels,0,0);
      return canvas;
    }catch{return null;}
  }
  async function scan(expected){
    const regions=authoredRegions();
    if(regions===null)return {ok:false,error:"ไม่พบโครงสร้างส่วนแนะนำรายวิชา"};
    let evidence=evaluate(regions,expected);
    if(evidence.reviewStatus==="evidence_found")return {ok:true,instructorEvidence:evidence};
    const deadline=Date.now()+55000;
    const bounded=(task,max)=>within(task,Math.max(0,Math.min(max,deadline-Date.now())));
    const initial=regions.flatMap((r,i)=>r.images.map(image=>({r,i,image})));
    const hasContext=({r,i})=>regions.some((other,j)=>other.section===r.section&&Math.abs(i-j)<=2
      &&(teacher.test(other.text)||teacher.test(other.title)||communication.test(other.text)||communication.test(other.title)||rolePrefix.test(other.text)||String(expected||"").split(/[,;/]/).some(n=>compact(n).length>=5&&compact(other.text).includes(compact(n)))));
    const priority=({r,i,image})=>Number(hasContext({r,i})||r.communication||communication.test(r.text)||communication.test(r.title))*10+Number(r.banner)*6+Number(rolePrefix.test(r.text))*5+Number(photoLabel.test(image.label))*8;
    const picks=initial.sort((a,b)=>priority(b)-priority(a)).slice(0,24);
    const diagnostics=[];
    for(let offset=0;offset<picks.length&&Date.now()<deadline-22000;offset+=4){
    await Promise.all(picks.slice(offset,offset+4).map(async({image,r})=>{
      const node=image.node;
      if(!node.complete||!node.naturalWidth)await bounded(()=>node.decode(),1400);
      if(!node.naturalWidth){diagnostics.push("image_unavailable");return;}
      const [nativeCodes,nativeFaces]=await Promise.all([
        typeof BarcodeDetector==="undefined"?null:bounded(()=>new BarcodeDetector({formats:["qr_code"]}).detect(node),1600),
        typeof FaceDetector==="undefined"?null:bounded(()=>new FaceDetector({fastMode:true,maxDetectedFaces:2}).detect(node),1600)
      ]);
      let codes=nativeCodes;
      image.qrSource=Array.isArray(codes)&&codes.length?"browser_barcode_detector":"";
      if(!Array.isArray(codes)||!codes.length){
        const local=localQr(node);
        if(local.status==="complete"){codes=local.codes;image.qrSource=codes.length?"local_jsqr":"";}
        else diagnostics.push(local.reason||"qr_detector_unavailable");
      }
      image.qr=Array.isArray(codes)&&codes.some(code=>qrContact(code.rawValue));
      image.qrDecoded=Array.isArray(codes)&&codes.length>0;
      if(codes?.length&&!image.qr)diagnostics.push("qr_destination_unverified");
      let faces=nativeFaces;
      image.faceSource=Array.isArray(faces)?"browser_face_detector":"";
      if((!Array.isArray(faces)||faces.length===0)&&!image.qrDecoded&&globalThis.SpuInstructorFace?.detect){
        const local=await bounded(()=>globalThis.SpuInstructorFace.detect(node),2500);
        if(local?.status==="complete"){faces=local.faces;image.faceSource=local.source;}
        else diagnostics.push(local?.reason||"face_detector_unavailable");
      }
      image.face=faces?.length===1;
      image.faceRejected=Array.isArray(faces)&&faces.length!==1;
      if(!Array.isArray(faces))diagnostics.push("face_detector_unavailable");
      if(!codes)diagnostics.push("qr_detector_unavailable");
    }));
    evidence=evaluate(regions,expected);
    if(evidence.reviewStatus==="evidence_found")break;
    }
    evidence=evaluate(regions,expected);
    const readImage=globalThis.dlearningOcr?.readImage;
    let ocrStatus="not_needed";
    for(const pick of picks){
      if(evidence.reviewStatus==="evidence_found")break;
      if(pick.image.qrDecoded&&!pick.image.face&&!pick.r.banner)continue;
      if(Date.now()>=deadline-300){ocrStatus="timeout";break;}
      if(!readImage||!pick.image.node.naturalWidth){diagnostics.push("ocr_unavailable");continue;}
      const prior=await bounded(()=>readImage(pick.image.node),Math.min(12500,Math.max(1000,deadline-Date.now()-500)));
      let read=prior;
      if((!prior||prior.status!=="read"||Number(prior.confidence)<55)&&deadline-Date.now()>8500){
        const canvas=preparedImage(pick.image.node);
        if(canvas)read=await bounded(()=>readImage(canvas,{retry:true,cacheKey:(pick.image.node.currentSrc||pick.image.node.src)+":prepared"}),8000)||prior;
      }
      ocrStatus=read?.status==="read"?"complete":read?.status||"timeout";
      diagnostics.push("ocr_"+ocrStatus);
      if(read?.status==="read"&&Number(read.confidence)>=55){
        pick.r.ocrText=[pick.r.ocrText,clean(read.text).slice(0,2500)].filter(Boolean).join("\n");
        pick.image.sameImageContext=(teacher.test(read.text)||communication.test(read.text)||rolePrefix.test(read.text))&&!unrelated.test(read.text)&&(contextualNames(read.text).length>0||contactKinds(read.text).length>0);
      }
      evidence=evaluate(regions,expected,"targeted_intro_ocr");
      if(evidence.reviewStatus==="evidence_found")break;
    }
    evidence=evaluate(regions,expected,"targeted_intro_ocr");
    if(evidence.reviewStatus!=="evidence_found"&&(initial.length>picks.length||diagnostics.length||!regions.length)){
      evidence.reviewStatus="uncertain_evidence";
    }
    evidence.targetedOcrStatus=ocrStatus;evidence.contextRegionCount=regions.length;evidence.imageCandidateCount=initial.length;evidence.imageInspectionLimit=picks.length;
    evidence.diagnostics=[...new Set(diagnostics)];
    evidence.regionDiagnostics=regions.map(region=>({
      location:region.title||region.section,hasTeacherContext:teacher.test(region.text)||teacher.test(region.title),hasVisualContactHeading:region.images.some(visualContactHeading),hasInlineInstructorRole:inlineInstructorRole.test(region.text),sameBlockCorroborated:localEvidence(region).corroborated,
      imageCount:region.images.length,nameCandidates:contextualNames(region.text),contacts:contactKinds(region.text,region.links)
    }));
    evidence.imageRegions=picks.map(({r,image})=>({location:r.title,source:r.banner?"course_banner":"intro_image",facePresent:!!image.face,faceSource:image.faceSource||"",sourceUrl:image.node.currentSrc||image.node.src||"",contactQr:!!image.qr,qrSource:image.qrSource||"",imageContext:!!image.sameImageContext}));
    return {ok:true,instructorEvidence:evidence};
  }
  chrome.runtime.onMessage.addListener((msg,_sender,sendResponse)=>{
    if(msg?.type!=="SCAN_GR_INSTRUCTOR_CONTEXT")return;
    scan(msg.expectedInstructor||"").then(sendResponse).catch(error=>sendResponse({ok:false,error:String(error?.message||error)}));
    return true;
  });
})();
