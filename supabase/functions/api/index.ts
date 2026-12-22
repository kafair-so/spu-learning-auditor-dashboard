// @ts-nocheck
import { createClient } from "npm:@supabase/supabase-js@2";
import { createRemoteJWKSet, jwtVerify } from "npm:jose@5";
import { applyAutomaticPublicationGate } from "./audit-quality.mjs";
import { legacyReviewKeys, score12569Snapshot, prepareLegacyReview, validateLegacyVideoDecisions, parseLegacyCourseProfile, reconcileLegacyResult } from "./criteria-12569.mjs";
import { applyReviewDecisionStatuses, canonicalReviewTarget, reusePriorReviewDecisions } from "./review-reuse.js";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const GOOGLE_CLIENT_ID = Deno.env.get("GOOGLE_CLIENT_ID") || "";
const GR_PUBLIC_CATALOG_URL = "https://docs.google.com/spreadsheets/d/e/2PACX-1vSrdzF0uLqoeVFjT2Dovsl3l82J7PdBgnTk2g_0VZTSMsZyceTrOgUn4l-JLixxY34FVqxzhMhqUQNP/pub?gid=131857057&single=true&output=csv";
const SHEET_STATUS_WEBHOOK_URL = Deno.env.get("SHEET_STATUS_WEBHOOK_URL") || "";
const SHEET_STATUS_WEBHOOK_SECRET = Deno.env.get("SHEET_STATUS_WEBHOOK_SECRET") || "";
const STATUS_SPREADSHEET_ID = "1q8Dfe2f79ehjk7NsefGGYP6UduajKJDV7E79w1_fKMg";
const AUDIT_MAX_SCORE = 110;
const AUDIT_EVIDENCE_BASE_URL = "https://kafair-so.github.io/spu-learning-auditor-dashboard/audit-evidence.html";
const CRITERIA_MODES = new Set(["current", "legacy_12569"]);
const ALLOWED_ORIGINS = new Set((Deno.env.get("ALLOWED_ORIGINS") ||
  "http://127.0.0.1:8765,http://localhost:8765,https://donut204.github.io,https://kafair-so.github.io")
  .split(",").map(value => value.trim()).filter(Boolean));
const GOOGLE_JWKS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const db = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false }
});

function criteriaRequest(body = {}) {
  const criteriaMode = String(body.criteriaMode || body.criteria_mode || "current").trim();
  if (!CRITERIA_MODES.has(criteriaMode)) throw Object.assign(new Error("invalid_criteria_mode"), { status:400 });
  const semesterCode = String(body.semesterCode || body.semester_code || (criteriaMode === "legacy_12569" ? "1/2569" : "")).trim();
  if (criteriaMode === "legacy_12569" && semesterCode !== "1/2569") throw Object.assign(new Error("invalid_semester_for_criteria"), { status:400 });
  return { criteriaMode, semesterCode };
}

// GRGS_Public is the read source. The private 69/1-GR tab is only
// written/verified by the authenticated Apps Script webhook.
// Allow slow Apps Script readback while staying below the worker's 45s request budget.
const SHEET_WEBHOOK_TIMEOUT_MS = 35000;
const GR_SHEET_MAX_ATTEMPTS = 5;
const SHEET_READBACK_TIMEOUT_MS = 10000;

async function inspectPublishedGrResult(id, expected) {
  try {
    const response = await fetch(GR_PUBLIC_CATALOG_URL + "&_=" + Date.now(), {
      cache:"no-store", signal:AbortSignal.timeout(SHEET_READBACK_TIMEOUT_MS)
    });
    if (!response.ok) return {publishedVerified:false,publishedError:"public_catalog_http_"+response.status};
    const matches = parseCsv(await response.text()).filter(row =>
      String(row.group || "").trim().toUpperCase() === "GR" &&
      courseId(row) === String(id));
    if (matches.length !== 1) return {publishedVerified:false,publishedError:"public_course_not_unique"};
    const row = matches[0];
    // Public reviewStatus/evidence are W/X. Public progress is U, NOT V.
    // Never claim that a published CSV verified the private V field.
    const publishedVerified = String(row.courseProfile || "").startsWith("691GR-") &&
      row.reviewStatus === expected.resultStatus && row.evidence === expected.evidenceUrl;
    return {publishedVerified,publishedVerificationSource:"GRGS_Public",
      liveSheetVerified:false,contentStatusVerified:false};
  } catch (error) {
    console.warn("sheet_status_readback_unavailable", {courseId:String(id), error:String(error?.name || "readback_error")});
    return {publishedVerified:false,publishedError:"public_readback_unavailable"};
  }
}

async function syncSheetStatusSafely(courseId, status, group, {diagnosePublished=true}={}) {
  if (!SHEET_STATUS_WEBHOOK_URL || !SHEET_STATUS_WEBHOOK_SECRET) return { configured:false };
  if (!["pass", "has_content", "no_content"].includes(status)) return { configured:true, skipped:true, reason:"result_not_publishable" };
  const normalizedGroup = String(group || "").trim().toUpperCase();
  if (normalizedGroup !== "GR") return { skipped:true, reason:"outside_gr_audit_scope" };
  if (!["GS", "GR"].includes(normalizedGroup)) return { configured:true, ok:false, error:"invalid_course_group" };
  const contentStatus = status === "no_content" ? "ไม่พบเนื้อหา" : "พบเนื้อหา";
  const resultStatus = status === "pass" ? "ผ่าน" : status === "no_content" ? "ไม่พบเนื้อหา" : "ไม่ผ่าน";
  const evidenceUrl = `${AUDIT_EVIDENCE_BASE_URL}?courseId=${encodeURIComponent(String(courseId || ""))}`;
  const expected = {contentStatus, resultStatus, evidenceUrl};
  try {
    const response = await fetch(SHEET_STATUS_WEBHOOK_URL, {
      signal:AbortSignal.timeout(SHEET_WEBHOOK_TIMEOUT_MS),
      method:"POST",
      headers:{ "Content-Type":"application/json" },
      body:JSON.stringify({
        secret:SHEET_STATUS_WEBHOOK_SECRET,
        spreadsheetId:STATUS_SPREADSHEET_ID,
        courseId:String(courseId || ""),
        group:normalizedGroup,
        contentStatus,
        resultStatus,
        evidenceUrl
      })
    });
    if (!response.ok) throw new Error(`sheet_status_sync_http_${response.status}`);
    const result = await response.json();
    if (result.ok !== true) throw new Error(result.error || "sheet_status_sync_failed");
    if (result.verified !== true || String(result.courseId) !== String(courseId) || result.group !== normalizedGroup || result.contentStatus !== contentStatus || result.resultStatus !== resultStatus || result.evidenceUrl !== evidenceUrl) throw new Error("sheet_status_sync_unverified");
    return {...result, configured:true, verificationSource:"apps_script_readback", liveSheetVerified:true};
  } catch (error) {
    const timedOut = ["AbortError","TimeoutError"].includes(error?.name);
    const message = timedOut ? "sheet_status_sync_timeout" : String(error?.message || error);
    console.warn("sheet_status_sync_failed", { courseId, status, group:normalizedGroup, error:message });
    // Public W/X is diagnostic only; V is not exposed. Keep the result
    // pending until the webhook verifies all three private values.
    const published = diagnosePublished && (timedOut || error?.name === "TypeError")
      ? await inspectPublishedGrResult(courseId, expected) : {};
    return { configured:true, ok:false, verified:false, pending:true, error:message, ...published };
  }
}

// Persist synchronization work independently of the browser. Only a verified
// live V/W/X readback is marked verified. A timeout is never counted as synced.
async function grSheetRpc(name, args={}) {
  const {data,error}=await db.rpc(name,args);
  if(error)throw Object.assign(new Error("sheet_queue_backend_unavailable"),{status:503});
  return data;
}
async function processGrSheetSync(courseId=null) {
  const task=await grSheetRpc("claim_gr_sheet_sync",{p_course_id:courseId});
  if(!task)return null;
  const result=await syncSheetStatusSafely(task.course_id,task.target_status,"GR",{diagnosePublished:false});
  const verified=result.ok===true&&result.verified===true&&result.liveSheetVerified===true;
  const reason=String(result.error||(result.configured===false?"webhook_not_configured":"sheet_sync_unconfirmed"));
  const permanent=!verified&&/^(?:unauthorized|spreadsheet_not_allowed|invalid_course_identity|invalid_status_update|content_result_mismatch|evidence_course_mismatch|duplicate_course_id|course_not_found|course_identity_changed|course_group_mismatch|sheet_not_found|webhook_not_configured)$/.test(reason);
  // Apps Script may finish after our HTTP timeout. Keep the six-minute lease
  // on ambiguous failures to avoid overlapping requests for the same course.
  const exhausted=!verified&&!permanent&&Number(task.attempts)>=GR_SHEET_MAX_ATTEMPTS;
  const hold=!verified&&!permanent;
  const finished=await grSheetRpc("finish_gr_sheet_sync",{p_course_id:task.course_id,p_run_id:task.run_id,p_target_status:task.target_status,p_lease_token:task.lease_token,p_outcome:verified?"verified":(permanent||exhausted)?"blocked":"pending",p_error:verified?null:reason,p_retry_seconds:Math.min(360,30*2**Math.min(4,Number(task.attempts||1)-1)),p_hold_lease:hold});
  return {courseId:task.course_id,runId:task.run_id,state:finished?.state||"pending",reason:verified?null:reason};
}
async function queuePublishedGrSync(courseId,runId) {
  const row=await grSheetRpc("register_gr_sheet_sync",{p_course_id:courseId,p_run_id:runId});
  if(!row)return {skipped:true,reason:"result_not_published"};
  if(row.state==="verified")return {ok:true,verified:true,liveSheetVerified:true,verificationSource:"durable_apps_script_readback"};
  // Registration must succeed before the worker may acknowledge a result.
  // Failure of the immediate mirror attempt cannot erase this durable work.
  let attempt=null;
  try{attempt=await processGrSheetSync(courseId);}
  catch(error){console.warn("gr_sheet_queue_attempt_deferred",{courseId,error:String(error?.message||error)});}
  if(attempt?.runId===runId&&attempt.state==="verified")return {ok:true,verified:true,liveSheetVerified:true,verificationSource:"apps_script_readback"};
  return {ok:false,verified:false,liveSheetVerified:false,durable:true,queued:true,pending:true,runId,state:attempt?.runId===runId?attempt.state:row.state,error:attempt?.reason||row.last_error||"sheet_sync_pending"};
}
async function grSheetOverview() {
  return await grSheetRpc("gr_sheet_sync_overview");
}

function corsHeaders(request) {
  const origin = request.headers.get("origin") || "";
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.has(origin) ? origin : "",
    "Access-Control-Allow-Headers": "authorization, content-type, apikey, x-client-info",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Vary": "Origin"
  };
}

function respond(request, status, body, cache = "no-store") {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(request), "Content-Type": "application/json; charset=utf-8", "Cache-Control": cache }
  });
}

function routeParts(request) {
  const path = new URL(request.url).pathname
    .replace(/^\/functions\/v1\/api\/?/, "")
    .replace(/^\/api\/?/, "");
  return path.split("/").filter(Boolean);
}

function bearer(request) {
  const value = request.headers.get("authorization") || "";
  const match = value.match(/^Bearer\s+(.+)$/i);
  return match ? match[1] : "";
}

async function identity(request) {
  const token = bearer(request);
  if (!token) throw Object.assign(new Error("missing_token"), { status: 401 });
  if (!GOOGLE_CLIENT_ID) throw Object.assign(new Error("google_client_id_not_configured"), { status: 500 });
  const { payload } = await jwtVerify(token, GOOGLE_JWKS, {
    issuer: ["https://accounts.google.com", "accounts.google.com"],
    audience: GOOGLE_CLIENT_ID
  });
  const email = String(payload.email || "").trim().toLowerCase();
  if (payload.email_verified !== true || !email.endsWith("@spu.ac.th")) {
    throw Object.assign(new Error("spu_account_required"), { status: 403 });
  }
  if (payload.hd && String(payload.hd).toLowerCase() !== "spu.ac.th") {
    throw Object.assign(new Error("spu_account_required"), { status: 403 });
  }
  return { email, name: String(payload.name || ""), subject: String(payload.sub || "") };
}

async function reviewer(request) {
  const user = await identity(request);
  const { data, error } = await db.from("reviewer_emails").select("email,active,role").eq("email", user.email).maybeSingle();
  if (error) throw error;
  if (!data || data.active !== true) throw Object.assign(new Error("reviewer_required"), { status: 403 });
  return { ...user, role: data.role || "admin" };
}

async function superAdmin(request) {
  const user = await reviewer(request);
  if (!["owner", "super_admin"].includes(user.role)) throw Object.assign(new Error("super_admin_required"), { status: 403 });
  return user;
}

function normalizeAdminEmail(value) {
  const email = String(value || "").trim().toLowerCase();
  if (!/^[^\s@]+@spu\.ac\.th$/.test(email)) throw Object.assign(new Error("invalid_spu_email"), { status: 400 });
  return email;
}

async function listAccessUsers(request) {
  const actor = await superAdmin(request);
  const { data, error } = await db.from("reviewer_emails")
    .select("email,display_name,role,active,created_at,created_by,updated_at")
    .order("role", { ascending: false }).order("email", { ascending: true });
  if (error) throw error;
  const rank = { owner: 0, super_admin: 1, admin: 2 };
  const users = (data || []).sort((a, b) => (rank[a.role] ?? 9) - (rank[b.role] ?? 9) || a.email.localeCompare(b.email))
    .map(user => ({
      ...user,
      is_current_user: user.email === actor.email,
      can_edit: actor.role === "owner" || (user.role === "admin" && actor.role === "super_admin") || user.email === actor.email,
      can_toggle: user.email !== actor.email && user.role !== "owner" && (actor.role === "owner" || user.role === "admin")
    }));
  return { users, actorRole: actor.role, actorEmail: actor.email };
}

async function saveAccessUser(request) {
  const actor = await superAdmin(request);
  const payload = await request.json();
  const email = normalizeAdminEmail(payload.email);
  const role = ["admin", "super_admin", "owner"].includes(String(payload.role || "admin")) ? String(payload.role || "admin") : null;
  if (!role) throw Object.assign(new Error("invalid_reviewer_role"), { status: 400 });
  const now = new Date().toISOString();
  const { data: existing, error: lookupError } = await db.from("reviewer_emails")
    .select("email,role").eq("email", email).maybeSingle();
  if (lookupError) throw lookupError;
  if (role === "owner") {
    if (actor.role !== "owner") throw Object.assign(new Error("owner_required"), { status: 403 });
    const { data, error } = await db.rpc("transfer_reviewer_owner", {
      p_from_email: actor.email,
      p_to_email: email,
      p_display_name: String(payload.displayName || "").trim() || null
    });
    if (error) throw error;
    return { user: Array.isArray(data) ? data[0] : data, ownerTransferred: email !== actor.email };
  }
  if (existing?.role === "owner") throw Object.assign(new Error("owner_transfer_required"), { status: 409 });
  if (actor.role !== "owner" && (role === "super_admin" || existing?.role === "super_admin") && email !== actor.email) {
    throw Object.assign(new Error("owner_required"), { status: 403 });
  }
  if (actor.role !== "owner" && email === actor.email && role !== actor.role) {
    throw Object.assign(new Error("cannot_change_own_role"), { status: 409 });
  }
  const accessRecord = {
    email,
    display_name: String(payload.displayName || "").trim() || null,
    role,
    active: true,
    updated_at: now
  };
  if (!existing) accessRecord.created_by = actor.email;
  const { data, error } = await db.from("reviewer_emails").upsert(accessRecord, { onConflict: "email" })
    .select("email,display_name,role,active,created_at,created_by,updated_at").single();
  if (error) throw error;
  return { user: data };
}

async function setAccessUserStatus(request, emailPart) {
  const actor = await superAdmin(request);
  const email = normalizeAdminEmail(decodeURIComponent(emailPart));
  const payload = await request.json();
  if (typeof payload.active !== "boolean") throw Object.assign(new Error("active_boolean_required"), { status: 400 });
  if (email === actor.email) throw Object.assign(new Error("cannot_change_own_access"), { status: 409 });
  const { data: existing, error: lookupError } = await db.from("reviewer_emails")
    .select("email,role").eq("email", email).maybeSingle();
  if (lookupError) throw lookupError;
  if (!existing) throw Object.assign(new Error("access_user_not_found"), { status: 404 });
  if (existing.role === "owner") throw Object.assign(new Error("owner_record_protected"), { status: 409 });
  if (existing.role === "super_admin" && actor.role !== "owner") throw Object.assign(new Error("owner_required"), { status: 403 });
  const { data, error } = await db.from("reviewer_emails")
    .update({ active: payload.active, updated_at: new Date().toISOString() })
    .eq("email", email).select("email,display_name,role,active,created_at,created_by,updated_at").single();
  if (error) throw error;
  return { user: data };
}

function adminResultRecord(row) {
  const source = row.internal_status==="needs_review"&&row.source_payload?.criteriaMode==="legacy_12569" ? resolvedRunSource(row) : row.source_payload || {};
  const snapshot = source.evidenceSnapshot || {};
  const course = row.courses || {};
  const score = row.score == null ? null : Number(row.score);
  const reviewable = Number(row.reviewable_points || 0);
  const scoreModel = String(source.scoreModel || "");
  const legacy = source.criteriaMode === "legacy_12569" && scoreModel === "legacy_course_type_v1";
  const maxScore = legacy ? (Number(row.passing_score) === 40 ? 50 : 100) : AUDIT_MAX_SCORE;
  const scoreNeedsRefresh = row.internal_status === "needs_review" && !legacy && scoreModel !== "weekly_criterion_v2";
  return {
    runId: row.run_id,
    auditId: row.external_audit_id,
    courseId: row.course_id,
    courseCode: course.course_code || source.courseCode || "",
    courseTitle: course.course_title || source.courseTitle || "",
    courseProfile: source.courseProfile || course.course_title || "",
    courseUrl: course.course_url || source.courseUrl || "",
    group: course.course_group || source.group || "",
    faculty: course.faculty || source.faculty || "",
    instructors: course.instructor_names || source.instructors || [],
    internalStatus: row.internal_status,
    publicStatus: row.public_status || "",
    confirmedScore: score,
    possibleScore: score == null || scoreNeedsRefresh ? null : (legacy&&row.internal_status==="needs_review"?Math.min(maxScore,Math.max(score,Number(source.possibleScore??score))):Math.min(maxScore, score + reviewable)),
    ...(legacy ? {legacyReviewBlocked:source.legacyReviewBlocked===true,legacyRecommendedStatus:source.legacyRecommendedStatus||"",legacyStructureWarnings:source.legacyStructureWarnings||[],reviewCandidateCount:(source.reviewableCriteria||[]).length} : {}),
    maxScore,
    criteriaMode: source.criteriaMode || "current",
    scoreModel,
    scoreNeedsRefresh,
    threshold: row.passing_score == null ? null : Number(row.passing_score),
    hasContent: row.has_content,
    auditedAt: row.audited_at,
    auditorVersion: row.auditor_version || "",
    evidenceAvailable: Boolean(row.evidence_object_path),
    evidenceCount: Array.isArray(snapshot.activities) ? snapshot.activities.length : 0,
    reason: source.reason || row.internal_note || ""
  };
}

function resolvedRunSource(row) {
  const source = row.source_payload ? JSON.parse(JSON.stringify(row.source_payload)) : {};
  if(source.group==="GR"&&source.criteriaMode==="legacy_12569"&&source.semesterCode==="1/2569"&&row.courses?.course_credits)source.courseCredits=Number(row.courses.course_credits);
  const savedDecisions = source?.reviewConfirmation?.decisions;
  if (savedDecisions && typeof savedDecisions === "object") {
    applyReviewDecisionStatuses(source, savedDecisions, {
      confirmedScore:row.score, possibleScore:row.score,
      internalStatus:row.internal_status, publicStatus:row.public_status || row.internal_status
    });
  }
  if (row.internal_status === "needs_review" && source.group === "GR" && !(source.criteriaMode==="legacy_12569"&&Number(row.passing_score)===80)) {
    prepareLegacyReview(source);
    if(source.criteriaMode==="legacy_12569"&&(!Number.isFinite(Number(source.confirmedScore))||Number(source.confirmedScore)!==Number(row.score))){
      source.legacyReviewBlocked=true;source.legacyRecommendedStatus="audit_failed";source.reviewableCriteria=[];source.possibleScore=Number(row.score||0);
    }
  }
  return source;
}

function reviewerSummary(row, source = {}) {
  const saved = String(source?.reviewConfirmation?.note || "").trim();
  if (saved) return saved.slice(0, 1000);
  const internal = String(row?.internal_note || "");
  if (!internal.startsWith("reviewer_confirmation:")) return "";
  const separator = internal.indexOf(" | ");
  return separator >= 0 ? internal.slice(separator + 3).trim().slice(0, 1000) : "";
}

function historyRunRecord(row) {
  const source = resolvedRunSource(row);
  const score = row.score == null ? null : Number(row.score);
  const reviewable = Number(row.reviewable_points || 0);
  const scoreModel = String(source.scoreModel || "");
  const legacy = source.criteriaMode === "legacy_12569" && scoreModel === "legacy_course_type_v1";
  const maxScore = legacy ? (Number(row.passing_score) === 40 ? 50 : 100) : AUDIT_MAX_SCORE;
  const scoreNeedsRefresh = row.internal_status === "needs_review" && !legacy && scoreModel !== "weekly_criterion_v2";
  return {
    ...source,
    ...(legacy ? {reviewableCriteria:row.internal_status==="needs_review"&&!source.legacyReviewBlocked?legacyReviewKeys(source):[]} : {}),
    runId: row.run_id,
    auditedAt: row.audited_at,
    receivedAt: row.created_at,
    auditorVersion: row.auditor_version || "",
    internalStatus: row.internal_status,
    publicStatus: row.public_status || "",
    confirmedScore: score,
    possibleScore: score == null || scoreNeedsRefresh ? null : (legacy && row.internal_status === "needs_review" ? Number(source.possibleScore ?? score) : Math.min(maxScore, score + reviewable)),
    maxScore,
    criteriaMode: source.criteriaMode || "current",
    scoreModel,
    scoreNeedsRefresh,
    threshold: row.passing_score == null ? null : Number(row.passing_score),
    evidenceAvailable: Boolean(row.evidence_object_path),
    reviewerSummary: reviewerSummary(row, source)
  };
}

function publicHistoryRunRecord(row) {
  const source = row.source_payload || {};
  return {
    runId: row.run_id,
    auditedAt: row.audited_at,
    receivedAt: row.created_at,
    auditorVersion: row.auditor_version || "",
    publicStatus: row.public_status || "",
    criteriaMode: source.criteriaMode || "current",
    evidenceAvailable: Boolean(row.evidence_object_path),
    reviewerSummary: reviewerSummary(row, source)
  };
}

function prioritizeRun(rows = [], currentRunId = "", limit = 3) {
  const ordered = [...rows].sort((left, right) => {
    const leftCurrent = String(left.run_id) === String(currentRunId);
    const rightCurrent = String(right.run_id) === String(currentRunId);
    if (leftCurrent !== rightCurrent) return leftCurrent ? -1 : 1;
    const received = String(right.created_at || "").localeCompare(String(left.created_at || ""));
    if (received) return received;
    return String(right.run_id || "").localeCompare(String(left.run_id || ""));
  });
  return ordered.slice(0, limit);
}

function limitedAdminResultRecord(row) {
  const source = row.source_payload || {};
  const snapshot = source.evidenceSnapshot || {};
  const activities = Array.isArray(snapshot.activities) ? snapshot.activities : [];
  const course = row.courses || {};
  return {
    runId: row.run_id,
    courseId: row.course_id,
    courseCode: course.course_code || source.courseCode || "",
    courseTitle: course.course_title || source.courseTitle || "",
    courseProfile: source.courseProfile || course.course_title || "",
    courseUrl: course.course_url || source.courseUrl || "",
    group: course.course_group || source.group || "",
    faculty: course.faculty || source.faculty || "",
    instructors: course.instructor_names || source.instructors || [],
    publicStatus: row.public_status || "",
    evidenceCount: activities.length,
    auditedAt: row.audited_at,
    auditorVersion: row.auditor_version || "",
    evidenceAvailable: Boolean(row.evidence_object_path)
  };
}

// Only the current, validated catalog can enter reporting or worker queues.
async function activeCatalogIds() {
  const { data, error } = await db.from("courses").select("course_id")
    .eq("active", true).in("course_group", ["GR", "GS"]).limit(5000);
  if (error) throw error;
  return (data || []).map(course => course.course_id);
}

async function listAdminResults(request) {
  const user = await reviewer(request);
  const canSeeInternalReview = ["owner", "super_admin"].includes(user.role);
  // courses.latest_internal_run_id is maintained whenever an audit result is
  // ingested. Use that pointer instead of loading and sorting every historic
  // run (including its full evidence payload) on every dashboard refresh.
  const { data:catalog, error:catalogError } = await db.from("courses").select(
    "course_id,course_code,course_title,course_group,faculty,instructor_names,course_url,latest_internal_run_id,course_credits"
  ).eq("active", true).in("course_group", ["GR", "GS"]).limit(5000);
  if (catalogError) throw catalogError;
  const courses = (catalog || []).filter(course => course.latest_internal_run_id);
  if (!courses.length) return { records:[], role:user.role, restricted:!canSeeInternalReview };
  const runIds = courses.map(course => course.latest_internal_run_id);
  const { data:runs, error:runsError } = await db.from("audit_runs").select(
    "run_id,external_audit_id,course_id,internal_status,public_status,score,passing_score,reviewable_points,has_content,audited_at,auditor_version,evidence_object_path,source_payload,internal_note,created_at"
  ).in("run_id", runIds).limit(5000);
  if (runsError) throw runsError;
  const courseById = new Map(courses.map(course => [course.course_id, course]));
  const records = [];
  for (const row of runs || []) {
    if (!canSeeInternalReview && !row.public_status) continue;
    row.courses = courseById.get(row.course_id) || {};
    records.push(canSeeInternalReview ? adminResultRecord(row) : limitedAdminResultRecord(row));
  }
  records.sort((left, right) => String(right.auditedAt || "").localeCompare(String(left.auditedAt || "")));
  return { records, role:user.role, restricted:!canSeeInternalReview };
}

// The queue view is intentionally separate from the course-result view.  A
// reviewer can therefore see the live workload without treating historic runs
// as work that is still waiting to be checked.
async function queueOverview(request) {
  await reviewer(request);
  const { data: catalog, error: catalogError } = await db.from("courses")
    .select("course_id").eq("active", true).eq("course_group","GR").limit(5000);
  if (catalogError) throw catalogError;
  const activeCourseIds = new Set((catalog || []).map(course => course.course_id));
  const { data, error } = await db.from("audit_jobs").select(
    "job_id,course_id,kind,status,priority,attempts,created_at,updated_at,claimed_at,completed_at,last_error,batch_id,criteria_mode,semester_code,courses!audit_jobs_course_id_fkey(course_code,course_title,course_group)"
  ).order("updated_at", { ascending:false }).order("created_at", { ascending:false }).limit(5000);
  if (error) throw error;
  // A course can have historical jobs from previous audit rounds. Requeued
  // rows keep their original created_at, so updated_at must determine which
  // terminal state is current. The board still shows one state per course.
  const jobs = (data || []).filter(job => activeCourseIds.has(job.course_id));
  // Active work takes precedence over a later historical row such as a
  // cancelled duplicate.  Otherwise the dashboard can show 0 available
  // courses even while a queued job still exists for that course.
  const activeJobs = jobs.filter(job => job.status === "queued" || job.status === "running");
  const activeCourseIdsWithJobs = new Set(activeJobs.map(job => job.course_id));
  const seenTerminalCourses = new Set();
  const terminalJobs = jobs.filter(job => {
    if (activeCourseIdsWithJobs.has(job.course_id) || seenTerminalCourses.has(job.course_id)) return false;
    seenTerminalCourses.add(job.course_id);
    return true;
  });
  const currentJobs = [...activeJobs, ...terminalJobs];
  const count = status => currentJobs.filter(job => job.status === status).length;
  const current = currentJobs.find(job => job.status === "running") || null;
  const queueJobRecord = job => ({
    jobId: job.job_id,
    courseId: job.course_id,
    courseCode: job.courses?.course_code || job.course_id,
    courseTitle: job.courses?.course_title || "",
    group: job.courses?.course_group || "",
    kind: job.kind,
    status: job.status,
    priority: Number(job.priority || 0),
    attempts: job.attempts || 0,
    createdAt: job.created_at,
    startedAt: job.claimed_at,
    finishedAt: job.completed_at,
    error: job.last_error || "",
    criteriaMode:job.criteria_mode || "current",
    semesterCode:job.semester_code || ""
  });
  const recent = currentJobs.slice(0, 8).map(queueJobRecord);
  const pending = activeJobs
    .slice()
    .sort((left, right) => {
      if (left.status !== right.status) return left.status === "running" ? -1 : 1;
      if (left.status === "queued" && Number(left.priority || 0) !== Number(right.priority || 0)) {
        return Number(right.priority || 0) - Number(left.priority || 0);
      }
      return String(left.created_at || "").localeCompare(String(right.created_at || ""));
    })
    .map(queueJobRecord);
  return {
    queued: count("queued"),
    running: count("running"),
    completed: count("completed"),
    failed: count("failed"),
    cancelled: count("cancelled"),
    outstanding: count("queued") + count("running"),
    current: current ? pending.find(item => item.jobId === current.job_id) : null,
    pending,
    recent,
    sheetSync: await grSheetOverview(),
    generatedAt: new Date().toISOString()
  };
}

// Queue removal is intentionally a cancellation, not a hard delete. This
// keeps the operational history auditable and lets a course be queued again.
// A running job is never cancelled here because its worker may already be
// collecting evidence and submitting a result.
async function cancelQueuedJob(request, jobId) {
  const actor = await reviewer(request);
  if (!jobId) throw Object.assign(new Error("job_id_required"), { status:400 });
  const { data: job, error: findError } = await db.from("audit_jobs")
    .select("job_id,course_id,status").eq("job_id", jobId).maybeSingle();
  if (findError) throw findError;
  if (!job) throw Object.assign(new Error("queue_job_not_found"), { status:404 });
  await assertGrCourse(job.course_id);
  if (job.status === "running") throw Object.assign(new Error("queue_job_is_running"), { status:409 });
  if (job.status !== "queued") throw Object.assign(new Error("queue_job_not_waiting"), { status:409 });
  const now = new Date().toISOString();
  const { data, error } = await db.from("audit_jobs").update({
    status:"cancelled", last_error:`queue_removed_by:${actor.email}`, updated_at:now, completed_at:now
  }).eq("job_id", jobId).eq("status", "queued").select("job_id,course_id").maybeSingle();
  if (error) throw error;
  if (!data) throw Object.assign(new Error("queue_job_changed"), { status:409 });
  return { cancelled:true, jobId:data.job_id, courseId:data.course_id };
}

// A running cancellation is an explicit, terminal queue action, not an
// audit outcome. record_audit_result_v2 locks this same row and requires
// running status, so only one of cancellation and result commit can win.
function resumableStoppedJob(job,actor) {
  const email=String(actor.email||"").trim().toLowerCase();
  return job.status==="cancelled"&&email&&String(job.claimed_by||"").trim().toLowerCase()===email&&
    ["running_paused_by:"+email,"running_cancelled_by:"+email].includes(String(job.last_error||"").toLowerCase());
}
async function workerJobState(request,jobId) {
  const actor=await reviewer(request);
  const {data,error}=await db.from("audit_jobs").select("job_id,course_id,status,last_error,claimed_by").eq("job_id",jobId).maybeSingle();
  if(error)throw error;
  if(!data)throw Object.assign(new Error("queue_job_not_found"),{status:404});
  await assertGrCourse(data.course_id);
  return {jobId:data.job_id,courseId:data.course_id,status:data.status,cancelled:data.status==="cancelled",resumable:!!resumableStoppedJob(data,actor)};
}
async function cancelRunningJob(request,jobId,pause=false) {
  const actor=await reviewer(request);
  const {data:job,error:findError}=await db.from("audit_jobs").select("job_id,course_id,status,job_key,claimed_by,last_error").eq("job_id",jobId).maybeSingle();
  if(findError)throw findError;
  if(!job)throw Object.assign(new Error("queue_job_not_found"),{status:404});
  await assertGrCourse(job.course_id);
  if(pause&&String(job.claimed_by||"").toLowerCase()!==String(actor.email||"").toLowerCase())throw Object.assign(new Error("job_owned_by_another_worker"),{status:409});
  if(job.status==="cancelled")return {cancelled:true,jobId:job.job_id,courseId:job.course_id,resumable:!!resumableStoppedJob(job,actor)};
  if(job.status!=="running")throw Object.assign(new Error(job.status==="completed"?"job_already_completed":"job_is_not_running"),{status:409});
  const now=new Date().toISOString();
  // Retire the deterministic key: bulk enqueue must create a new job ID,
  // never reactivate an explicitly cancelled job with a stale worker result.
  const {data,error}=await db.from("audit_jobs").update({
    status:"cancelled",job_key:"cancelled:"+jobId,last_error:(pause?"running_paused_by:":"running_cancelled_by:")+actor.email,
    lease_expires_at:null,completed_at:now,updated_at:now
  }).eq("job_id",jobId).eq("status","running").eq("claimed_by",job.claimed_by).select("job_id,course_id").maybeSingle();
  if(error)throw error;
  if(!data){
    const state=await workerJobState(request,jobId);
    if(state.cancelled)return state;
    throw Object.assign(new Error(state.status==="completed"?"job_already_completed":"queue_job_changed"),{status:409});
  }
  return {cancelled:true,jobId:data.job_id,courseId:data.course_id,resumable:pause};
}

// Explicit resume is a new job, not a reactivation of the stopped run.
// Deterministic resume key makes repeated/retried requests idempotent.
async function resumeStoppedJob(request,jobId) {
  const actor=await reviewer(request);
  const {data:old,error}=await db.from("audit_jobs").select("job_id,course_id,status,claimed_by,last_error,criteria_mode,semester_code,priority,batch_id").eq("job_id",jobId).maybeSingle();
  if(error)throw error;
  if(!old)throw Object.assign(new Error("queue_job_not_found"),{status:404});
  await assertGrCourse(old.course_id);
  const owner=String(old.claimed_by||"").toLowerCase()===String(actor.email||"").toLowerCase();
  if(owner&&old.status==="cancelled"&&String(old.last_error||"").toLowerCase()==="running_resumed_by:"+String(actor.email||"").toLowerCase())return {queued:false,resumed:true,status:"resumed",courseId:old.course_id};
  if(!resumableStoppedJob(old,actor))throw Object.assign(new Error("job_not_resumable"),{status:409});
  const consume=async()=>{
    const {error}=await db.from("audit_jobs").update({last_error:"running_resumed_by:"+actor.email,updated_at:new Date().toISOString()}).eq("job_id",jobId).eq("status","cancelled").eq("last_error",old.last_error);
    if(error)throw error;
  };
  const rows=await fetchCurrentGrCatalog();
  if(!rows.some(r=>courseId(r)===String(old.course_id))){await consume();return {queued:false,reason:"course_not_available",courseId:old.course_id};}
  const key="resume:"+jobId;
  const prior=await db.from("audit_jobs").select("job_id,status").eq("job_key",key).maybeSingle();
  if(prior.error)throw prior.error;
  if(prior.data){await consume();return {queued:false,resumed:true,jobId:prior.data.job_id,status:prior.data.status,courseId:old.course_id};}
  const active=await db.from("audit_jobs").select("job_id,status").eq("course_id",old.course_id).in("status",["queued","running"]).order("created_at",{ascending:false}).limit(1).maybeSingle();
  if(active.error)throw active.error;
  if(active.data){await consume();return {queued:false,resumed:true,jobId:active.data.job_id,status:active.data.status,courseId:old.course_id};}
  const next=await db.from("audit_jobs").insert({job_key:key,course_id:old.course_id,kind:"retry",status:"queued",priority:Math.max(200,Number(old.priority||0)),criteria_mode:old.criteria_mode,semester_code:old.semester_code,batch_id:old.batch_id}).select("job_id,status").single();
  if(next.error?.code==="23505"){
    const again=await db.from("audit_jobs").select("job_id,status").eq("job_key",key).maybeSingle();
    if(again.error)throw again.error;
    if(again.data){await consume();return {queued:false,resumed:true,jobId:again.data.job_id,status:again.data.status,courseId:old.course_id};}
  }
  if(next.error)throw next.error;
  await consume();
  return {queued:true,resumed:true,jobId:next.data.job_id,status:next.data.status,courseId:old.course_id};
}

// Persisted on the server so an extension reinstall or a closed browser does
// not lose an explicit stop. Only expose the authenticated worker's own jobs.
async function stoppedWorkerJobs(request){
  const actor=await reviewer(request);
  const {data,error}=await db.from("audit_jobs").select("job_id,course_id,completed_at")
    .eq("status","cancelled").eq("claimed_by",actor.email).eq("last_error","running_paused_by:"+actor.email)
    .order("completed_at",{ascending:false}).limit(50);
  if(error)throw error;
  return {jobs:(data||[]).map(j=>({jobId:j.job_id,courseId:j.course_id,stoppedAt:j.completed_at}))};
}

async function clearQueuedJobs(request) {
  const actor = await reviewer(request);
  const ids = await grCourseIds(false);
  if (!ids.length) return {cancelled:0,runningSkipped:0};
  const now = new Date().toISOString();
  const { data, error } = await db.from("audit_jobs").update({
    status:"cancelled", last_error:`queue_cleared_by:${actor.email}`, updated_at:now, completed_at:now
  }).eq("status", "queued").in("course_id",ids).select("job_id");
  if (error) throw error;
  const { count: running, error: countError } = await db.from("audit_jobs")
    .select("job_id", { count:"exact", head:true }).eq("status", "running").in("course_id",ids);
  if (countError) throw countError;
  return { cancelled:(data || []).length, runningSkipped:Number(running || 0) };
}

async function adminHistory(request, courseId) {
  const user = await reviewer(request);
  if (!["owner", "super_admin"].includes(user.role)) return publicHistory(courseId);
  const { data: course, error: courseError } = await db.from("courses")
    .select("course_id,course_code,course_title,course_group,faculty,instructor_names,course_url,latest_internal_run_id,published_run_id,course_credits")
    .eq("course_id", courseId).maybeSingle();
  if (courseError) throw courseError;
  if (!course) return null;
  const { data: runs, error } = await db.from("audit_runs")
    .select("run_id,audited_at,created_at,auditor_version,internal_status,public_status,score,passing_score,reviewable_points,evidence_object_path,source_payload,internal_note")
    .eq("course_id", courseId).order("created_at", { ascending:false }).limit(10);
  if (error) throw error;
  return {
    courseId: course.course_id,
    courseCode: course.course_code || "",
    courseTitle: course.course_title || "",
    courseProfile: course.course_title || "",
    courseUrl: course.course_url || "",
    group: course.course_group || "",
    faculty: course.faculty || "",
    instructors: course.instructor_names || [],
    runs: prioritizeRun(runs || [], course.latest_internal_run_id).map(row=>historyRunRecord({...row,courses:course}))
  };
}

async function decideAdminResult(request, runId) {
  const actor = await superAdmin(request);
  const payload = await request.json();
  const { data: currentRun, error: currentRunError } = await db.from("audit_runs")
    .select("run_id,course_id,internal_status,score,passing_score,reviewable_points,audited_at,evidence_object_path,source_payload")
    .eq("run_id", runId).single();
  if (currentRunError) throw currentRunError;
  await assertGrCourse(currentRun.course_id);
  const legacy = currentRun.source_payload?.criteriaMode === "legacy_12569";
  const source = currentRun.source_payload || {};
  if (legacy) {
    const context=await resolveLegacyCourseContext(await loadGrCourseForJob(currentRun.course_id));
    source.courseCredits=context.credits;
    prepareLegacyReview(source);
  }
  const legacyKeys = legacy ? legacyReviewKeys(source) : [];
  if (!["needs_review", "has_content"].includes(currentRun.internal_status) || (legacy ? source.legacyReviewBlocked || (!legacyKeys.length && (currentRun.internal_status !== "needs_review" || source.criteriaScorecard?.status === "needs_review")) : Number(currentRun.reviewable_points || 0) <= 0)) {
    throw Object.assign(new Error("review_decision_not_available"), { status:409 });
  }
  const minimum = Math.max(0, Number(currentRun.score || 0));
  const cap = legacy ? (Number(currentRun.passing_score) === 40 ? 50 : 100) : AUDIT_MAX_SCORE;
  const maximum = Math.min(cap, minimum + Math.max(0, Number(currentRun.reviewable_points || 0)));
  const snapshot = source.evidenceSnapshot || {};
  const reviewableCriteria = legacy ? legacyKeys : Array.isArray(source.reviewableCriteria) && source.reviewableCriteria.length
    ? source.reviewableCriteria
    : (snapshot.weeks || []).flatMap((week, weekIndex) => (week.criteria || [])
      .filter((item) => item.status === "needs_review")
      .map((item, criterionIndex) => ({ session:week.session || weekIndex + 1, criterion:item.criterion || criterionIndex + 1 })));
  const manualKeys = String(source.group || "").toUpperCase() === "GN" ? [] : [
    "student_meetings", "video_quality", "media_placement", "submission_policy", "backup"
  ];
  const reviewCount = Math.round(maximum - minimum);
  const criterionKeys = reviewableCriteria.map((item) => `criterion:${item.session}:${item.criterion}`);
  const manualReviewKeys = manualKeys.map((key) => `manual:${key}`);
  const criterionLimit = manualReviewKeys.length ? Math.max(0, reviewCount - manualReviewKeys.length) : reviewCount;
  const reviewKeys = legacy ? criterionKeys : [...criterionKeys.slice(0, criterionLimit), ...manualReviewKeys].slice(0, reviewCount);
  if (!legacy && (!reviewKeys.length || reviewKeys.length !== Math.round(maximum - minimum))) {
    throw Object.assign(new Error("review_items_not_available"), { status:409 });
  }
  const submitted = Array.isArray(payload.reviewDecisions) ? payload.reviewDecisions : [];
  if(legacy&&submitted.some(item=>typeof item?.accepted!=="boolean"))throw Object.assign(new Error("review_decisions_invalid"),{status:400});
  const supplied = new Map(submitted.map((item) => [String(item?.key || ""), item?.accepted === true]));
  if (submitted.length !== reviewKeys.length || supplied.size !== reviewKeys.length || reviewKeys.some((key) => !supplied.has(key))) {
    throw Object.assign(new Error("review_decisions_incomplete"), { status:400 });
  }
  if (legacy) {
    try { validateLegacyVideoDecisions(source, reviewKeys, Array.isArray(payload.evidenceDecisions)?payload.evidenceDecisions:[], supplied); }
    catch(error){throw Object.assign(new Error(error.message),{status:400});}
  }
  const weighted = legacy ? score12569Snapshot(source, Object.fromEntries(supplied)) : null;
  if (legacy && (score12569Snapshot(source).total !== minimum || weighted.passScore !== Number(currentRun.passing_score) || weighted.status === "needs_review")) throw Object.assign(new Error("legacy_score_recheck_required"), {status:409});
  const confirmedScore = legacy ? weighted.total : minimum + reviewKeys.filter((key) => supplied.get(key)).length;
  const threshold = Number(currentRun.passing_score || 80);
  const decision = (legacy ? weighted.status === "pass" : confirmedScore >= threshold) ? "pass" : "has_content";
  const reviewerNote = String(payload.note || "").trim().slice(0, 1000);
  const evidenceDecisions = Array.isArray(payload.evidenceDecisions) ? payload.evidenceDecisions.slice(0,500).map((item) => ({
    key:String(item?.key || "").slice(0,legacy?4096:500),
    criterionKey:String(item?.criterionKey || "").slice(0,100),
    decision:["use","not_use"].includes(item?.decision) ? item.decision : "",
    seconds:Math.max(0,Math.min(43200,Math.round(Number(item?.seconds || 0))))
  })).filter((item) => item.key && item.criterionKey && item.decision) : [];
  const inheritedDecisions = source?.reviewConfirmation?.decisions && typeof source.reviewConfirmation.decisions === "object" ? source.reviewConfirmation.decisions : {};
  const inheritedEvidence = Array.isArray(source?.reviewConfirmation?.evidenceDecisions) ? source.reviewConfirmation.evidenceDecisions : [];
  const reviewConfirmation = {
    confirmedAt:new Date().toISOString(), reviewer:actor.email, note:reviewerNote,
    decisions:{ ...inheritedDecisions, ...Object.fromEntries(reviewKeys.map((key) => [key, supplied.get(key)])) },
    evidenceDecisions:[...inheritedEvidence, ...evidenceDecisions].filter((item, index, list) => list.findLastIndex((candidate) => candidate.key === item.key && candidate.criterionKey === item.criterionKey) === index)
  };
  const resolvedSource = applyReviewDecisionStatuses(source, reviewConfirmation.decisions, {
    confirmedScore, possibleScore:confirmedScore, internalStatus:decision, publicStatus:decision
  });
  resolvedSource.reviewConfirmation = reviewConfirmation;
  if (legacy) {
    resolvedSource.criteriaScorecard = weighted;
    resolvedSource.evidenceSnapshot.criteriaScorecard = weighted;
    resolvedSource.reviewableCriteria = [];
    resolvedSource.legacyReviewBlocked=false;
    resolvedSource.legacyRecommendedStatus=decision;
    resolvedSource.reason=decision==="pass"?"legacy_12569_score_and_gates_passed":"legacy_12569_below_threshold_or_gate_failed";
    for(const week of resolvedSource.evidenceSnapshot.weeks||[]){
      for(const item of week.criteria||[]){
        const key=`criterion:${week.session}:${item.criterion}`;
        if(!supplied.has(key))continue;
        if(Object.prototype.hasOwnProperty.call(item,"scoreValue"))delete item.scoreValue;
        const media=evidenceDecisions.filter(entry=>entry.criterionKey===key);
        if(media.length){const used=media.filter(entry=>entry.decision==="use"),seconds=used.reduce((sum,entry)=>sum+entry.seconds,0);item.originalDetail=item.originalDetail||item.detail;item.detail=`ผู้ตรวจยืนยัน ${used.length} จาก ${media.length} ลิงก์ · เวลารวม ${Math.floor(seconds/3600)}:${String(Math.floor(seconds%3600/60)).padStart(2,"0")}:${String(seconds%60).padStart(2,"0")} · ${supplied.get(key)?"ผ่าน":"ไม่ผ่าน"}`;}
      }
    }
    for(const activity of resolvedSource.evidenceSnapshot.activities||[]){
      const session=Number(activity.auditSession)||Number(String(activity.section||"").match(/\d+/)?.[0])||0;
      const key=`criterion:${session}:${session===1?4:3}`;
      const entry=evidenceDecisions.find(item=>item.criterionKey===key&&item.key===String(activity.externalUrl||activity.href||"").trim());
      if(entry&&["video","video_candidate"].includes(activity.kind)){activity.mediaReviewDecision=entry.decision;activity.reviewerDurationSeconds=entry.decision==="use"?entry.seconds:0;activity.reviewerDurationConfirmed=true;activity.reviewerConfirmedAt=reviewConfirmation.confirmedAt;activity.reviewExcluded=entry.decision==="not_use";}
    }
  }
  const {data:latestCourse,error:latestError} = await db.from("courses").select("latest_internal_run_id").eq("course_id",currentRun.course_id).single();
  if (latestError) throw latestError;
  if (latestCourse.latest_internal_run_id !== currentRun.run_id) throw Object.assign(new Error("review_run_not_latest"),{status:409});
  const note = `reviewer_confirmation:${actor.email}${reviewerNote ? ` | ${reviewerNote}` : ""}`;
  const { data: run, error: runError } = await db.from("audit_runs")
    .update({ internal_status:decision, public_status:decision, score:confirmedScore, reviewable_points:0, internal_note:note, source_payload:resolvedSource })
    .eq("run_id", runId)
    .select("run_id,course_id,score,audited_at,evidence_object_path").single();
  if (runError) throw runError;
  const { data: course, error: courseError } = await db.from("courses")
    .select("course_id,course_code,course_title,course_group,faculty,instructor_names,course_url")
    .eq("course_id", run.course_id).single();
  if (courseError) throw courseError;
  const now = new Date().toISOString();
  const { error: courseUpdateError } = await db.from("courses").update({
    latest_internal_run_id:run.run_id, published_run_id:run.run_id, public_status:decision, updated_at:now
  }).eq("course_id", run.course_id);
  if (courseUpdateError) throw courseUpdateError;
  const { error: publishError } = await db.from("public_course_results").upsert({
    course_id:course.course_id, course_code:course.course_code, course_title:course.course_title,
    course_group:course.course_group, faculty:course.faculty, instructor_names:course.instructor_names,
    course_url:course.course_url, status:decision, score:run.score, audited_at:run.audited_at,
    published_run_id:run.run_id, evidence_available:Boolean(run.evidence_object_path), published_at:now
  }, { onConflict:"course_id" });
  if (publishError) throw publishError;
  const sheetSync = await queuePublishedGrSync(run.course_id, run.run_id);
  return { runId:run.run_id, courseId:run.course_id, internalStatus:decision, publicStatus:decision, sheetSync };
}

function parseCsv(text) {
  const rows = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], next = text[i + 1];
    if (ch === '"' && quoted && next === '"') { cell += '"'; i++; }
    else if (ch === '"') quoted = !quoted;
    else if (ch === "," && !quoted) { row.push(cell); cell = ""; }
    else if ((ch === "\n" || ch === "\r") && !quoted) {
      if (ch === "\r" && next === "\n") i++;
      row.push(cell); if (row.some(Boolean)) rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  if (rows.length < 2) return [];
  const headers = rows[0].map(value => value.trim());
  return rows.slice(1).map(values => Object.fromEntries(headers.map((key, i) => [key, String(values[i] || "").trim()])));
}

function courseId(row) {
  try { const url = new URL(row.courseLink); const id = url.searchParams.get("id") || ""; return /^\d+$/.test(id) && url.protocol === "https:" && ["dlearning.spu.ac.th","ilearning.spu.ac.th"].includes(url.hostname) && url.pathname === "/course/view.php" ? id : ""; }
  catch { return ""; }
}

function isSoloSpecialInstructorCourse(row) {
  const teacherType = String(row.teacherType || "").replace(/\s+/g, " ").trim();
  const declaredCount = Number(String(row.teacherCount || "").replace(/,/g, ""));
  const instructorCount = Number.isFinite(declaredCount) && declaredCount > 0
    ? declaredCount
    : String(row.instructors || "").split(/[,;|\n]+/).map(value => value.trim()).filter(Boolean).length;
  return instructorCount === 1 && /^อาจารย์พิเศษ(?:\s*\([^)]*\))?$/.test(teacherType);
}

function parseGrPublicCatalog(text) {
  const records = parseCsv(text);
  const required = ["group","courseCode","credits","courseProfile","courseName","faculty","instructors","teacherType","courseLink"];
  if (!records.length || !required.every(key => Object.prototype.hasOwnProperty.call(records[0], key))) {
    throw Object.assign(new Error("invalid_GRGS_Public_headers"), {status:422});
  }
  const gr = records.filter(row => String(row.group || "").trim().toUpperCase() === "GR");
  if (!gr.length) throw Object.assign(new Error("empty_GRGS_Public_GR_catalog"), {status:422});
  const seen = new Set();
  return gr.map(row => {
    const id = courseId(row);
    const code = String(row.courseCode || "").trim();
    const profile = String(row.courseProfile || "").trim();
    if (!id || !code || !profile.startsWith("691GR-"+code.toUpperCase()+"(")) {
      throw Object.assign(new Error("invalid_GRGS_Public_course_identity"), {status:422});
    }
    if (seen.has(id)) throw Object.assign(new Error("conflicting_duplicate_course_id"), {status:422});
    seen.add(id);
    const credits=Number(String(row.credits||"").match(/^(\d+)\s*\(/)?.[1]);
    if(!Number.isInteger(credits)||credits<1||credits>30)throw Object.assign(new Error("invalid_GRGS_Public_credits"),{status:422});
    return {group:"GR",courseCode:code,credits,courseProfile:profile,courseName:row.courseName,
      faculty:row.faculty,instructors:row.instructors,courseLink:row.courseLink};
  });
}

// GRGS_Public is the authoritative current reporting scope. Validate the
// whole response before any write; never treat a failed request as an empty catalog.
// GR queue lookups share a short-lived positive snapshot. Never retire a job
// from this cache. Explicit catalog sync and removal confirmation always fetch live.
const GR_CACHE_MS = 300000;
const catalogTimes = new WeakMap();
async function rememberGrCatalog(rows) {
  const observed_at=catalogTimes.get(rows);
  if(!observed_at)return;
  const entries=rows.map(({courseCode,courseProfile,credits,courseLink})=>({courseCode,courseProfile,credits,courseLink}));
  try {
    const {error}=await db.from("gr_catalog_cache").upsert({scope:"691GR",observed_at,entries},{onConflict:"scope"}).abortSignal(AbortSignal.timeout(2500));
    if(error)console.warn("GR cache write failed",error.code);
  }catch{console.warn("GR cache write unavailable");}
}
async function recentGrCatalog() {
  try{
    const {data,error}=await db.from("gr_catalog_cache").select("observed_at,entries").eq("scope","691GR")
      .gt("observed_at",new Date(Date.now()-GR_CACHE_MS).toISOString()).abortSignal(AbortSignal.timeout(2500)).maybeSingle();
    if(error||!data)return null;
    const age=Date.now()-Date.parse(data.observed_at),rows=data.entries;
    if(!(age>=0&&age<GR_CACHE_MS)||!Array.isArray(rows)||!rows.length)return null;
    const ids=new Set();
    for(const row of rows){
      const id=courseId(row);
      if(!id||ids.has(id)||!row.courseCode||!row.courseProfile.startsWith("691GR-"+row.courseCode.toUpperCase()+"(")
        ||!Number.isInteger(row.credits)||row.credits<1||row.credits>30)return null;
      ids.add(id);
    }
    return rows;
  }catch{return null;}
}
async function fetchCurrentGrCatalog(save=true) {
  for(let attempt=0;attempt<2;attempt++){
    const observed=new Date().toISOString();
    let text;
    try {
      const response=await fetch(GR_PUBLIC_CATALOG_URL+"&_="+Date.now(),{
        cache:"no-store",signal:AbortSignal.timeout(attempt?8000:30000)
      });
      if(!response.ok)throw Object.assign(new Error("catalog_GRGS_Public_http_"+response.status),{status:503,http:response.status});
      text=await response.text();
    }catch(error){
      console.warn("GR catalog read failed",attempt+1,error.http||error.name);
      if(!attempt&&(!error.http||error.http>=500||error.http===408||error.http===429)){
        await new Promise(resolve=>setTimeout(resolve,500+Math.random()*500));
        continue;
      }
      if(error.http)throw error;
      throw Object.assign(new Error("legacy_course_profile_catalog_unavailable"),{status:503});
    }
    const rows=parseGrPublicCatalog(text);
    catalogTimes.set(rows,observed);
    if(save)await rememberGrCatalog(rows);
    return rows;
  }
}
async function grRowsForCourse(id){
  const recent=await recentGrCatalog();
  if(recent?.some(row=>courseId(row)===String(id)))return recent;
  return fetchCurrentGrCatalog();
}
function catalogIdentity(rows) {
  return JSON.stringify(rows.map(r=>[courseId(r),r.courseCode,r.courseProfile,r.credits,r.courseLink]).sort((a,b)=>a[0].localeCompare(b[0])));
}
function catalogRemovalPlan(activeRows, rows) {
  const ids=new Set(rows.map(courseId));
  const removed=activeRows.map(r=>String(r.course_id)).filter(id=>!ids.has(id));
  if(activeRows.length&&rows.length<activeRows.length*0.8)throw Object.assign(new Error("catalog_shrink_requires_manual_review"),{status:409});
  // Also guard replacement of a large fraction even when new courses mask shrinkage.
  if(activeRows.length&&removed.length>activeRows.length*0.2)throw Object.assign(new Error("catalog_shrink_requires_manual_review"),{status:409});
  return removed;
}
async function checkGrSheet(removed,rows){
  if(!removed.length)return "none";
  try{
    const res=await fetch(GR_PUBLIC_CATALOG_URL.replace("gid=131857057","gid=1339443713")+"&_="+Date.now(),{cache:"no-store",signal:AbortSignal.timeout(12000)});
    if(!res.ok)return "manual";
    const records=parseCsv(await res.text());
    const ids=new Set(records.map(r=>courseId({courseLink:r.link})).filter(Boolean));
    if(removed.some(id=>ids.has(id)))return "conflict";
    if(!records.length||!("รหัสวิชา" in records[0])||!rows.every(r=>ids.has(courseId(r))))return "manual";
    return "verified";
  }catch{return "manual";}
}
async function syncCatalog(options=null) {
  const rawRows = await fetchCurrentGrCatalog(false);
  if (!rawRows.length || rawRows.some(row => !courseId(row))) {
    throw Object.assign(new Error("invalid_or_incomplete_course_catalog"), { status: 422 });
  }
  const byId = new Map();
  const now = new Date().toISOString();
  for (const row of rawRows) {
    const id = courseId(row);
    const group = String(row.group || "").trim().toUpperCase();
    if (byId.has(id)) {
      throw Object.assign(new Error("conflicting_duplicate_course_id"), { status: 422 });
    }
    byId.set(id, {
      course_id: id,
      course_code: row.courseCode || null,
      course_title: row.courseName || row.courseProfile || row.courseCode || "ไม่ระบุชื่อรายวิชา",
      course_group: group,
      course_credits:row.credits,
      faculty: row.faculty || null,
      instructor_names: String(row.instructors || "").split(",").map(value => value.trim()).filter(Boolean),
      course_url: row.courseLink || null,
      active: true,
      last_seen_at: now,
      updated_at: now
    });
  }
  const courses = [...byId.values()];
  const {data:protectedRows,error:protectedError} = await db.from("courses").select("course_id").neq("course_group","GR").in("course_id",courses.map(row=>row.course_id));
  if (protectedError) throw protectedError;
  if (protectedRows?.length) throw Object.assign(new Error("catalog_conflicts_with_protected_gs"),{status:409});
  const { count: previousCount, error: previousError } = await db.from("courses")
    .select("course_id", { count: "exact", head: true }).eq("active", true).eq("course_group", "GR");
  if (previousError) throw previousError;
  if (previousCount && courses.length < previousCount * 0.8) {
    throw Object.assign(new Error("catalog_shrink_requires_manual_review"), { status: 409 });
  }
  const {data:activeGr,error:activeGrError} = await db.from("courses")
    .select("course_id,course_code,course_title,course_url,course_credits,faculty,instructor_names,catalog_version").eq("active",true).eq("course_group","GR").limit(5000);
  if(activeGrError)throw activeGrError;
  if(Number(previousCount||0)!==(activeGr||[]).length)throw Object.assign(new Error("catalog_active_snapshot_incomplete"),{status:409});
  const removedIds=catalogRemovalPlan(activeGr||[],rawRows);
  // A normal report retirement (e.g. no enrolled students) is not a failure.
  // Require a second consistent, independently fetched, fully validated
  // snapshot before deactivating anything. Preserve the 20% safety limit.
  if(removedIds.length&&options?.mode!=="preview"){
    const confirmation=await fetchCurrentGrCatalog(false);
    if(catalogIdentity(confirmation)!==catalogIdentity(rawRows))throw Object.assign(new Error("catalog_changed_during_sync"),{status:409});
  }
  // The old timestamp-based version changed on every button click.  That
  // made an unchanged Google Sheet look like a new catalog and produced
  // duplicate queue rows.  Fingerprint only the audit-relevant catalog data.
  const fingerprint = courses.map(course => ({
    course_id: course.course_id,
    course_code: course.course_code,
    course_title: course.course_title,
    course_group: course.course_group,
    faculty: course.faculty,
    course_url: course.course_url,
    course_credits:course.course_credits,
    course_profile:rawRows.find(row=>courseId(row)===course.course_id)?.courseProfile||""
  })).sort((a, b) => a.course_id.localeCompare(b.course_id));
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(fingerprint)));
  const version = `sheet-gr-${Array.from(new Uint8Array(hash)).map(byte => byte.toString(16).padStart(2, "0")).join("").slice(0, 20)}`;
  courses.forEach(course => { course.catalog_version = version; });
  if(options){
    const old=new Map(activeGr.map(c=>[c.course_id,c]));
    const label=c=>({id:c.course_id,code:c.course_code,title:c.course_title});
    const added=courses.filter(c=>!old.has(c.course_id)).map(label);
    const removed=activeGr.filter(c=>removedIds.includes(c.course_id)).map(label).sort((a,b)=>a.id.localeCompare(b.id));
    const fields=["course_title","course_code","course_credits","faculty","course_url","instructor_names"];
    const updated=courses.filter(c=>old.has(c.course_id)&&fields.some(k=>JSON.stringify(c[k])!==JSON.stringify(old.get(c.course_id)[k]))).map(label);
    const second=await checkGrSheet(removedIds,rawRows);
    const before=activeGr.map(({course_id,catalog_version})=>({course_id,catalog_version})).sort((x,y)=>x.course_id.localeCompare(y.course_id));
    const material=JSON.stringify([version,before,second,removed,updated,courses.map(c=>[c.course_id,c.instructor_names])]);
    const token=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(material)))).join("-");
    if(options.mode==="preview")return {count:courses.length,previous:before.length,added,removed,updated,second,token};
    if(options.token!==token)throw Object.assign(new Error("catalog_changed_during_sync"),{status:409});
    if(second==="conflict"||second==="manual"&&options.checked!==true)throw Object.assign(new Error("verify_gr_sheet"),{status:409});
    const {error}=await db.rpc("apply_gr_catalog_preview",{p_courses:courses,p_before:before,p_removed:removedIds});
    if(error)throw Object.assign(new Error(error.message==="catalog_course_running"?error.message:"catalog_sync_recheck"),{status:409});
    await rememberGrCatalog(rawRows);
    return {count:courses.length,retiredCount:removed.length,addedCount:added.length,updatedCount:updated.length};
  }
  for (let offset = 0; offset < courses.length; offset += 500) {
    const { error } = await db.from("courses").upsert(courses.slice(offset, offset + 500), { onConflict: "course_id" });
    if (error) throw error;
  }
  const staleIds=removedIds;
  if (staleIds.length) {
    const { error: disableError } = await db.from("courses")
      .update({ active: false, updated_at: now }).eq("course_group","GR").eq("active",true).neq("catalog_version",version).in("course_id", staleIds);
    if (disableError) throw disableError;
    const { error: cancelError } = await db.from("audit_jobs")
      .update({ status: "cancelled", last_error: "course_removed_from_active_catalog", updated_at: now, completed_at:now, lease_expires_at:null })
      .in("course_id", staleIds).eq("status", "queued");
    if (cancelError) throw cancelError;
  }
  await rememberGrCatalog(rawRows);
  return { version, count: courses.length, retiredCount:staleIds.length };
}

async function publicResults() {
  const activeIds = await activeCatalogIds();
  if (!activeIds.length) return [];
  const { data, error } = await db.from("public_course_results")
    .select("course_id,course_code,course_title,course_group,faculty,instructor_names,course_url,status,score,audited_at,published_run_id,evidence_available,published_at")
    .in("course_id", activeIds).order("course_code", { ascending: true }).limit(5000);
  if (error) throw error;
  return (data || []).map(({ score, ...record }) => record);
}

async function publicHistory(courseId) {
  const { data: activeCourse, error: activeError } = await db.from("courses")
    .select("course_id,course_code,course_title,course_group,faculty,instructor_names,course_url")
    .eq("course_id", courseId).eq("active", true).in("course_group", ["GR", "GS"]).maybeSingle();
  if (activeError) throw activeError;
  if (!activeCourse) return null;
  const { data: publicRow, error: publicError } = await db.from("public_course_results").select("*").eq("course_id", courseId).maybeSingle();
  if (publicError) throw publicError;
  if (!publicRow) return {
    courseId: activeCourse.course_id,
    courseCode: activeCourse.course_code || "",
    courseTitle: activeCourse.course_title || "",
    courseProfile: activeCourse.course_title || "",
    courseUrl: activeCourse.course_url || "",
    group: activeCourse.course_group || "",
    faculty: activeCourse.faculty || "",
    instructors: activeCourse.instructor_names || [],
    runs: []
  };
  const { data: runs, error } = await db.from("audit_runs")
    .select("run_id,audited_at,created_at,auditor_version,internal_status,public_status,score,passing_score,reviewable_points,evidence_object_path,source_payload,internal_note")
    .eq("course_id", courseId).not("public_status", "is", null)
    .order("created_at", { ascending: false }).limit(10);
  if (error) throw error;
  const { score, ...safePublicRow } = publicRow;
  return { ...safePublicRow, runs: prioritizeRun(runs || [], publicRow.published_run_id).map(publicHistoryRunRecord) };
}

function visibleLegacyDetail(item,session,credits){
 const detail=String(item?.detail||""),original=String(item?.originalDetail||"");
 const clean=value=>String(value||"").replace(/\s*·\s*ผ่อนปรน[^·]*/gi,"").replace(/ผ่านตามค่าผ่อนปรน/g,"ผ่าน").trim();
 if(Number(item?.criterion)!==(Number(session)===1?4:3))return clean(detail);
 const clock=seconds=>{const n=Math.max(0,Math.round(Number(seconds)||0));return Math.floor(n/3600)+":"+String(Math.floor(n%3600/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0");};
 const c=Number(credits),meta=Number(item?.legacyVideoReview?.nominal||0),nominal=Number.isInteger(c)&&c>0?c*(Number(session)===1?900:1800):meta;
 const pair=detail.match(/(\d{1,2}:\d{2}(?::\d{2})?)\s*\/\s*(?:ขั้นต่ำหลังผ่อนปรน\s*)?(\d{1,2}:\d{2}(?::\d{2})?)/);
 const originalPair=original.match(/(\d{1,2}:\d{2}(?::\d{2})?)\s*\/\s*(\d{1,2}:\d{2}(?::\d{2})?)/);
 const manual=detail.match(/เวลารวม\s*(\d{1,2}:\d{2}(?::\d{2})?)/);
 const observed=manual?.[1]||pair?.[1]||(item?.legacyVideoReview?.observed!=null?clock(item.legacyVideoReview.observed):null);
 const target=nominal>0?clock(nominal):originalPair?.[2]||(!/ผ่อนปรน/.test(detail)?pair?.[2]:"");
 if(observed){const tail=clean(detail).split("·").slice(1).filter(t=>!/ผ่อนปรน|ขั้นต่ำ|^ *ผ่าน *$|^ *ไม่ผ่าน *$/.test(t)).map(t=>t.trim()).filter(Boolean);return "เวลาวิดีโอที่นับได้ "+observed+(target?" / "+target:"")+(tail.length?" · "+tail.join(" · "):"");}
 return clean(detail).replace(/\/\s*ขั้นต่ำหลังผ่อนปรน\s*\d{1,2}:\d{2}(?::\d{2})?/g,"").replace(/ขั้นต่ำหลังผ่อนปรน[^·]*/g,"").trim();
}

function publicEvidenceSnapshot(snapshot, legacy=false, credits=null) {
  const source = snapshot && typeof snapshot === "object" ? snapshot : {};
  const weeks = Array.isArray(source.weeks) ? source.weeks.map(week => ({
    session: week.session,
    section: week.section || "",
    criteria: Array.isArray(week.criteria) ? week.criteria.map(item => ({
      criterion: item.criterion,
      label: item.label || "",
      detail: legacy?visibleLegacyDetail(item,week.session,credits):(item.detail || ""),
      status: item.status === "needs_review" ? "fail" : item.status === "pass_tolerance"&&legacy?"pass":item.status
    })) : []
  })) : [];
  const activities = Array.isArray(source.activities) ? source.activities.map(item => ({
    section: item.section || "",
    title: item.title || "",
    kind: item.kind || "",
    externalUrl: item.externalUrl || "",
    href: item.href || "",
    accessNote: item.accessNote || "",
    linkStatus: item.linkStatus || ""
  })) : [];
  return { weeks, activities };
}

async function downloadEvidenceSnapshot(path) {
  const { data, error } = await db.storage.from("audit-evidence").download(path);
  if (error) throw error;
  return JSON.parse(await data.text());
}

async function evidence(request, courseId, runId) {
  const { data: run, error } = await db.from("audit_runs")
    .select("evidence_object_path,public_status,source_payload,criteria_mode,semester_code,courses!audit_runs_course_id_fkey(course_credits)").eq("course_id", courseId).eq("run_id", runId).maybeSingle();
  if (error) throw error;
  if (!run || !run.public_status) return null;
  const legacy=run.criteria_mode==="legacy_12569"&&run.semester_code==="1/2569";
  const credits=run.source_payload?.courseCredits||run.courses?.course_credits;
  const resolvedSnapshot = resolvedRunSource(run).evidenceSnapshot;
  if (resolvedSnapshot && typeof resolvedSnapshot === "object") {
    return { snapshot:publicEvidenceSnapshot(resolvedSnapshot,legacy,credits) };
  }
  if (!run.evidence_object_path) return null;
  return { snapshot:publicEvidenceSnapshot(await downloadEvidenceSnapshot(run.evidence_object_path),legacy,credits) };
}

async function adminEvidence(request, courseId, runId) {
  const user = await reviewer(request);
  if (!["owner", "super_admin"].includes(user.role)) return evidence(request, courseId, runId);
  const { data: run, error } = await db.from("audit_runs")
    .select("evidence_object_path,source_payload,internal_status,score,public_status,courses!audit_runs_course_id_fkey(course_credits)").eq("course_id", courseId).eq("run_id", runId).maybeSingle();
  if (error) throw error;
  const resolvedSnapshot = run ? resolvedRunSource(run).evidenceSnapshot : null;
  if (resolvedSnapshot && typeof resolvedSnapshot === "object") return { snapshot:resolvedSnapshot };
  if (!run?.evidence_object_path) return null;
  const { data, error: signError } = await db.storage.from("audit-evidence").createSignedUrl(run.evidence_object_path, 300);
  if (signError) throw signError;
  return data;
}

async function ingestReviewerResult(request) {
  const user = await reviewer(request);
  const payload = await request.json();
  const externalId = String(payload.auditId || payload.runId || "").trim();
  const course = String(payload.courseId || "").trim();
  const allowed = new Set(["pass", "needs_review", "has_content", "no_content", "audit_failed"]);
  if (!externalId || !course || !allowed.has(payload.internalStatus)) {
    throw Object.assign(new Error("invalid_audit_result"), { status: 400 });
  }
  if (String(payload.group || "").toUpperCase() !== "GR") throw Object.assign(new Error("outside_gr_audit_scope"),{status:409});
  await assertGrCourse(course);
  const now = new Date().toISOString();
  const {criteriaMode,semesterCode}=criteriaRequest(payload);

  const jobKey = `manual:${course}:${criteriaMode}:${semesterCode}:${externalId}`;
  let { data: job, error: jobError } = await db.from("audit_jobs")
    .select("job_id,status").eq("job_key", jobKey).maybeSingle();
  if (jobError) throw jobError;
  if (job?.status === "completed") return { courseId: course, duplicate: true };
  if (!job) {
    const inserted = await db.from("audit_jobs").insert({
      job_key: jobKey, course_id: course, kind: "retry", status: "running",criteria_mode:criteriaMode,semester_code:semesterCode,
      priority: 100, claimed_by: user.email, claimed_at: now,
      lease_expires_at: new Date(Date.now() + 20 * 60 * 1000).toISOString(), attempts: 1
    }).select("job_id,status").single();
    if (inserted.error) throw inserted.error;
    job = inserted.data;
  } else if (job.status !== "running") {
    const restarted = await db.from("audit_jobs").update({
      status: "running", claimed_by: user.email, claimed_at: now,
      lease_expires_at: new Date(Date.now() + 20 * 60 * 1000).toISOString(), updated_at: now
    }).eq("job_id", job.job_id).select("job_id,status").single();
    if (restarted.error) throw restarted.error;
    job = restarted.data;
  }
  return await submitResult(new Request(request.url, {
    method: "POST",
    headers: request.headers,
    body: JSON.stringify(payload)
  }), job.job_id);
}

// An explicit recheck is intentionally one course at a time.  The catalog is
// synchronized first, so a retired course can never be queued by an old row
// in the browser report.
async function queueOneCourse(request) {
  await reviewer(request);
  const body = await request.json().catch(() => ({}));
  const courseId = String(body.courseId || "").trim();
  const { criteriaMode, semesterCode } = criteriaRequest(body);
  if (!courseId) throw Object.assign(new Error("course_id_required"), { status:400 });
  // Never enqueue a stale browser row, including a title that already has a profile.
  const currentRows=await grRowsForCourse(courseId);
  if(!currentRows.some(row=>String(new URL(row.courseLink).searchParams.get("id"))===courseId))return {queued:false,reason:"course_not_available"};
  const { data: course, error: courseError } = await db.from("courses")
    .select("course_id").eq("course_id", courseId).eq("active", true).eq("course_group","GR").maybeSingle();
  if (courseError) throw courseError;
  if (!course) return { queued:false, reason:"course_not_available" };

  const { data: activeJob, error: activeJobError } = await db.from("audit_jobs")
    .select("job_id,status").eq("course_id", courseId).in("status", ["queued", "running"])
    .order("created_at", { ascending:false }).limit(1).maybeSingle();
  if (activeJobError) throw activeJobError;
  if (activeJob) return {
    queued:false,
    reason:activeJob.status === "running" ? "course_is_running" : "course_already_queued",
    jobId:activeJob.job_id,
    courseId
  };

  const { data: job, error: insertError } = await db.from("audit_jobs").insert({
    job_key:`manual:${courseId}:${crypto.randomUUID()}`,
    course_id:courseId,
    kind:"retry",
    status:"queued",
    priority:120,
    criteria_mode:criteriaMode,
    semester_code:semesterCode
  }).select("job_id").single();
  if (insertError) {
    if (insertError.code === "23505") return { queued:false, reason:"course_already_queued", courseId };
    throw insertError;
  }
  return { queued:true, jobId:job.job_id, courseId };
}

async function purgeRetiredEvidence(limit = 20) {
  const { data: paths, error } = await db.rpc("claim_retired_evidence_paths", { p_limit: limit });
  if (error) throw error;
  for (const item of paths || []) {
    const path = item.evidence_object_path;
    const { error: removeError } = await db.storage.from("audit-evidence").remove([path]);
    if (removeError) {
      await db.rpc("fail_retired_evidence_path", { p_evidence_object_path: path, p_error: removeError.message });
      continue;
    }
    const { error: completeError } = await db.rpc("complete_retired_evidence_path", { p_evidence_object_path: path });
    if (completeError) throw completeError;
  }
}

function normalizeCloudAudioEvidence(payload) {
  const activities = Array.isArray(payload?.evidenceSnapshot?.activities) ? payload.evidenceSnapshot.activities : [];
  for (const item of activities) {
    const raw = [item?.externalUrl, item?.href, item?.title, item?.resource?.target, item?.resource?.name].filter(Boolean).join(" ");
    let decoded = raw;
    for (let index = 0; index < 3; index += 1) {
      try { decoded = decodeURIComponent(decoded); } catch { break; }
    }
    if (!/\.(?:m4a|mp3|wav|ogg|oga|aac|flac|opus|wma)(?:$|[?#&\s])/i.test(decoded)) continue;
    item.mediaType = "audio";
    if (item.kind === "podcast") {
      item.mediaStatus = "podcast_audio";
      item.accessNote = "ยืนยันว่าเป็นคลิปเสียงจากชนิดไฟล์ — ให้ผู้ตรวจกรอกและยืนยันเวลา";
    }
  }
  return payload;
}

function resolveAutomaticInstructorCriterion(payload) {
  const snapshot = payload?.evidenceSnapshot || {};
  const summary = snapshot.instructorSummary || {};
  const complete = summary.identityComplete === true && summary.contactComplete === true
    && (summary.hasInstructorPhoto === true || summary.reviewStatus === "evidence_found");
  if (!complete) return payload;
  const firstWeek = Array.isArray(snapshot.weeks) ? snapshot.weeks.find((week) => Number(week?.session) === 1) : null;
  const criterion = Array.isArray(firstWeek?.criteria) ? firstWeek.criteria.find((item) => Number(item?.criterion) === 2 || /ข้อมูลผู้สอน/.test(String(item?.title || item?.label || ""))) : null;
  const reviewable = Array.isArray(payload.reviewableCriteria) ? payload.reviewableCriteria : [];
  const instructorReview = (item) => Number(item?.session) === 1 && (Number(item?.criterion) === 2 || /ข้อมูลผู้สอน/.test(String(item?.title || item?.label || "")));
  const hadReviewableInstructor = reviewable.some(instructorReview);
  const criterionNeededReview = criterion?.status === "needs_review";
  if (criterion) criterion.status = "pass";
  payload.reviewableCriteria = reviewable.filter((item) => !instructorReview(item));
  // Some 0.13.x payloads already included the instructor point but retained a
  // stale reviewable row.  Add the point only when the criterion itself was
  // still pending (or when the old payload had no criterion row at all).
  const addPoint = criterionNeededReview || (!criterion && hadReviewableInstructor);
  const confirmed = Math.max(0, Number(payload.confirmedScore ?? payload.score ?? 0)) + (addPoint ? 1 : 0);
  const possible = Math.max(confirmed, Number(payload.possibleScore ?? confirmed));
  const threshold = Number(payload.threshold ?? 80);
  payload.confirmedScore = confirmed;
  payload.possibleScore = possible;
  payload.internalStatus = confirmed >= threshold ? "pass" : possible >= threshold ? "needs_review" : "has_content";
  payload.automaticInstructorResolution = { resolved:true, basis:"complete_instructor_summary", resolvedAt:new Date().toISOString() };
  return payload;
}

async function attachPriorEvidenceDecisions(courseId, payload) {
  const activities = Array.isArray(payload?.evidenceSnapshot?.activities) ? payload.evidenceSnapshot.activities : [];
  if (!activities.length) return payload;
  const { data:recentRuns, error } = await db.from("audit_runs")
    .select("run_id,score,passing_score,source_payload,created_at")
    .eq("course_id", courseId).eq("criteria_mode","current").eq("semester_code",payload.semesterCode || "").order("created_at", { ascending:false }).limit(10);
  if (error) throw error;
  const previous = (recentRuns || []).find((run) => run?.source_payload?.reviewConfirmation?.decisions);
  if (!previous) return payload;
  const previousPayload = previous.source_payload || {};
  const confirmation = previousPayload.reviewConfirmation || {};
  const decisions = Array.isArray(confirmation.evidenceDecisions) ? confirmation.evidenceDecisions : [];
  if (decisions.length) {
    const byTarget = new Map(decisions.map((item) => [canonicalReviewTarget(item.key), item]));
    const failures = new Set(["access_denied","login_required","link_unavailable","link_error","reviewer_confirmed_unreadable"]);
    const reused = [];
    for (const item of activities) {
      if (failures.has(item.mediaStatus) || /broken|unavailable|denied|login/i.test(String(item.linkStatus || ""))) continue;
      const target = canonicalReviewTarget(item.externalUrl || item.href || "");
      const prior = byTarget.get(target);
      if (!prior) continue;
      item.reviewReused = true;
      item.reviewerConfirmedAt = confirmation.confirmedAt || null;
      item.priorEvidenceDecision = prior.decision;
      if (prior.seconds > 0) item.reviewerDurationSeconds = prior.seconds;
      reused.push({ ...prior, key:target, reviewer:confirmation.reviewer || "", confirmedAt:confirmation.confirmedAt || null });
    }
    if (reused.length) payload.priorEvidenceDecisions = reused;
  }

  reusePriorReviewDecisions(payload, previousPayload, previous.run_id);
  return payload;
}

async function grCourseIds(activeOnly = true) {
  let query = db.from("courses").select("course_id").eq("course_group","GR");
  if (activeOnly) query = query.eq("active",true);
  const {data,error} = await query.limit(5000);
  if (error) throw error;
  return (data || []).map(row=>row.course_id);
}

async function loadGrCourseForJob(courseId) {
  const {data:course,error}=await db.from("courses")
    .select("course_id,course_code,course_title,course_group,course_url,faculty,instructor_names,course_credits")
    .eq("course_id",courseId).eq("course_group","GR").maybeSingle();
  if(error)throw error;
  if(!course)throw Object.assign(new Error("outside_gr_audit_scope"),{status:409});
  return course;
}

async function resolveLegacyCourseContext(course, currentRows = null) {
  if(!course||course.course_group!=="GR")throw Object.assign(new Error("outside_gr_audit_scope"),{status:409});
  let meta=parseLegacyCourseProfile(course.course_title);
  let catalogRow=null;
  if(currentRows){
    const matches=currentRows.filter(row=>courseId(row)===String(course.course_id));
    if(matches.length!==1)throw Object.assign(new Error(matches.length?"legacy_course_profile_not_unique":"course_removed_from_active_catalog"),{status:409});
    catalogRow=matches[0];
    meta=parseLegacyCourseProfile(catalogRow.courseProfile);
  }else if(!meta){
    // Some i-Learning titles do not carry the profile. Resolve only the exact
    // published GR Course ID; never infer from course code or default to T.
    const rows=(await grRowsForCourse(course.course_id)).filter(row=>courseId(row)===String(course.course_id));
    if(rows.length!==1)throw Object.assign(new Error("legacy_course_profile_not_unique"),{status:409});
    meta=parseLegacyCourseProfile(rows[0].courseProfile);
  }
  if(!meta||!meta.profile.startsWith("691GR-"+String(course.course_code||"").trim().toUpperCase()+"("))throw Object.assign(new Error("legacy_course_type_not_verified"),{status:409});
  const credits=Number(catalogRow?catalogRow.credits:course.course_credits);
  if(!Number.isInteger(credits)||credits<1||credits>30)throw Object.assign(new Error("legacy_course_credits_not_verified"),{status:409});
  if(catalogRow&&Number(course.course_credits)!==credits)throw Object.assign(new Error("legacy_course_catalog_credits_changed"),{status:409});
  return {...meta,credits};
}

async function claimGrJob(worker) {
  const ids = await grCourseIds();
  if (!ids.length) return null;
  let currentRows=null;
  // Refresh a cache miss or conflict before considering cancellation.
  for (let attempt=0;attempt<Math.max(4,ids.length+4);attempt++) {
    const now = new Date().toISOString();
    const eligible = `status.eq.queued,and(status.eq.running,lease_expires_at.lt.${now})`;
    const {data:candidate,error:findError} = await db.from("audit_jobs").select("job_id,course_id,attempts,criteria_mode,semester_code").in("course_id",ids).or(eligible).order("priority",{ascending:false}).order("created_at",{ascending:true}).limit(1).maybeSingle();
    if (findError) throw findError;
    if (!candidate) return null;
    const course=await loadGrCourseForJob(candidate.course_id);
    if(!currentRows){
      const recent=await recentGrCatalog();
      const row=recent?.find(r=>courseId(r)===String(candidate.course_id));
      if(row&&row.courseCode===course.course_code&&row.credits===Number(course.course_credits)&&row.courseLink===course.course_url){
        try{
          if(candidate.criteria_mode==="legacy_12569")await resolveLegacyCourseContext(course,recent);
          currentRows=recent;
        }catch{ /* verify against live source below */ }
      }
      if(!currentRows)currentRows=await fetchCurrentGrCatalog();
    }
    let context;
    try{
      if(!currentRows.some(row=>courseId(row)===String(candidate.course_id)))throw Object.assign(new Error("course_removed_from_active_catalog"),{status:409});
      context=candidate.criteria_mode==="legacy_12569"?await resolveLegacyCourseContext(course,currentRows):null;
    }catch(error){
      if(!catalogTimes.has(currentRows))throw Object.assign(new Error("legacy_course_profile_catalog_unavailable"),{status:503});
      const reason=String(error.message||error);
      if(!["course_removed_from_active_catalog","legacy_course_profile_not_unique","legacy_course_type_not_verified","legacy_course_credits_not_verified","legacy_course_catalog_credits_changed"].includes(reason))throw error;
      // Retire only this exact eligible job, not a live job or any old audit.
      // Never re-use a canceled job ID on re-enqueue.
      const {error:skipError}=await db.from("audit_jobs").update({status:"cancelled",job_key:"cancelled:"+candidate.job_id,last_error:reason,completed_at:now,lease_expires_at:null,updated_at:now})
        .eq("job_id",candidate.job_id).eq("course_id",candidate.course_id).or(eligible);
      if(skipError)throw skipError;
      continue;
    }
    const metadata=context?{courseProfile:context.profile,courseTrack:context.track,gnTrack:context.track,credits:context.credits}:{};
    const {data,error} = await db.from("audit_jobs").update({
      status:"running",claimed_by:worker,claimed_at:now,lease_expires_at:new Date(Date.now()+45*60000).toISOString(),attempts:Number(candidate.attempts||0)+1,updated_at:now
    }).eq("job_id",candidate.job_id).eq("course_id",candidate.course_id).or(eligible).select("*").maybeSingle();
    if (error) throw error;
    if (data) return {...data,...metadata,course:{...course,...metadata}};
    if(!catalogTimes.has(currentRows))currentRows=null;
  }
  return null;
}

async function assertGrCourse(courseId) {
  const {data,error} = await db.from("courses").select("course_group").eq("course_id",courseId).maybeSingle();
  if (error) throw error;
  if (data?.course_group !== "GR") throw Object.assign(new Error("outside_gr_audit_scope"),{status:409});
}

async function recoverCompletedWorkerResult(jobMeta, externalId, course) {
  // A newly inserted run and job completion share the transaction timestamp.
  // Reject historical runs of the same course from a different job.
  if (!jobMeta.completed_at) throw Object.assign(new Error("completed_job_missing_timestamp"),{status:409});
  const {data:saved,error} = await db.from("audit_runs")
    .select("run_id,internal_status,public_status,quality_gate:source_payload->qualityGate")
    .eq("course_id",course).eq("external_audit_id",externalId)
    .eq("criteria_mode",jobMeta.criteria_mode).eq("semester_code",jobMeta.semester_code)
    .eq("created_at",jobMeta.completed_at).maybeSingle();
  if (error) throw error;
  if (!saved) throw Object.assign(new Error("completed_job_result_not_matched"),{status:409});
  const {data:published,error:publishedError} = await db.from("courses")
    .select("course_group,published_run_id,public_status").eq("course_id",course).single();
  if (publishedError) throw publishedError;
  const sheetSync = published.published_run_id === saved.run_id && published.public_status === saved.public_status
    ? await queuePublishedGrSync(course, saved.run_id)
    : {skipped:true,reason:"result_not_published"};
  const gate = saved.quality_gate;
  return {runId:saved.run_id,courseId:course,alreadyStored:true,
    automaticPublication:gate?.approved !== false,qualityFailures:gate?.failures || [],sheetSync};
}

async function submitResult(request, jobId) {
  await reviewer(request);
  const submittedPayload = await request.json();
  const { data:jobMeta, error:jobMetaError } = await db.from("audit_jobs").select("course_id,criteria_mode,semester_code,status,completed_at").eq("job_id", jobId).single();
  if (jobMetaError) throw jobMetaError;
  const expectedCriteria = criteriaRequest({criteriaMode:jobMeta.criteria_mode,semesterCode:jobMeta.semester_code});
  const suppliedCriteria = criteriaRequest(submittedPayload);
  if (expectedCriteria.criteriaMode !== suppliedCriteria.criteriaMode || expectedCriteria.semesterCode !== suppliedCriteria.semesterCode) {
    throw Object.assign(new Error("audit_result_criteria_mismatch"), { status:409 });
  }
  submittedPayload.criteriaMode = expectedCriteria.criteriaMode;
  submittedPayload.semesterCode = expectedCriteria.semesterCode;
  const course = String(submittedPayload.courseId || "").trim();
  if (String(submittedPayload.group || "").toUpperCase() !== "GR") throw Object.assign(new Error("outside_gr_audit_scope"),{status:409});
  if (course !== String(jobMeta.course_id)) throw Object.assign(new Error("audit_result_course_mismatch"), { status:409 });
  await assertGrCourse(course);
  const retryExternalId = String(submittedPayload.auditId || submittedPayload.runId || "").trim();
  if (!retryExternalId) throw Object.assign(new Error("invalid_audit_result"),{status:400});
  if (jobMeta.status === "completed") return await recoverCompletedWorkerResult(jobMeta, retryExternalId, course);
  if (jobMeta.status === "cancelled") throw Object.assign(new Error("job_cancelled"),{status:409});
  if (jobMeta.status !== "running") throw Object.assign(new Error("job_is_not_running"),{status:409});
  normalizeCloudAudioEvidence(submittedPayload);
  if (expectedCriteria.criteriaMode === "current" && submittedPayload.internalStatus !== "audit_failed") {
    resolveAutomaticInstructorCriterion(submittedPayload);
    await attachPriorEvidenceDecisions(course, submittedPayload);
  }
  const { payload, gate } = applyAutomaticPublicationGate(submittedPayload);
  if (expectedCriteria.criteriaMode === "legacy_12569" && payload.internalStatus !== "audit_failed") {
    if (!gate.approved) throw Object.assign(new Error("legacy_result_quality_invalid"), {status:422});
    const expected=await resolveLegacyCourseContext(await loadGrCourseForJob(course));
    reconcileLegacyResult(payload,expected);
    if(payload.legacyScoreReconciliation.changed) {
      console.info("legacy_result_reconciled",JSON.stringify({jobId,courseId:course,...payload.legacyScoreReconciliation}));
    }
  }
  // Technical failures remain failures; normalize only the legacy theory threshold.
  if(expectedCriteria.criteriaMode==="legacy_12569"&&expectedCriteria.semesterCode==="1/2569"&&payload.internalStatus==="audit_failed"&&Number(payload.threshold)===80)payload.threshold=70;
  const externalId = String(payload.auditId || payload.runId || "").trim();
  const allowed = new Set(["pass", "needs_review", "has_content", "no_content", "audit_failed"]);
  if (!externalId || !course || !allowed.has(payload.internalStatus)) throw Object.assign(new Error("invalid_audit_result"), { status: 400 });
  const {data:latestJob,error:latestJobError}=await db.from("audit_jobs").select("status").eq("job_id",jobId).single();
  if(latestJobError)throw latestJobError;
  if(latestJob.status==="cancelled")throw Object.assign(new Error("job_cancelled"),{status:409});
  if(latestJob.status!=="running")throw Object.assign(new Error("job_is_not_running"),{status:409});
  const path = `evidence/${course}/${externalId}.json`;
  const bytes = new TextEncoder().encode(JSON.stringify(payload.evidenceSnapshot || {}));
  const { error: uploadError } = await db.storage.from("audit-evidence").upload(path, bytes, {
    contentType: "application/json", cacheControl: "0", upsert: true
  });
  if (uploadError) throw uploadError;
  const hasConfirmedScore = payload.confirmedScore != null || payload.score != null;
  const maxScore = expectedCriteria.criteriaMode === "legacy_12569" ? (Number(payload.threshold) === 40 ? 50 : 100) : AUDIT_MAX_SCORE;
  const confirmedScore = Math.max(0, Math.min(maxScore, Number(payload.confirmedScore ?? payload.score ?? 0)));
  const reportedPossibleScore = Number(payload.possibleScore ?? confirmedScore);
  const reviewablePoints = Math.max(0, Math.min(maxScore, reportedPossibleScore) - confirmedScore);
  const { data, error } = await db.rpc("record_audit_result_v2", {
    p_job_id: jobId, p_external_audit_id: externalId, p_internal_status: payload.internalStatus,
    p_score: hasConfirmedScore ? confirmedScore : null, p_passing_score: payload.threshold ?? null,
    p_reviewable_points: reviewablePoints,
    p_has_content: payload.hasContent ?? null, p_audited_at: payload.auditedAt || new Date().toISOString(),
    p_auditor_version: payload.auditorVersion || null, p_schema_version: Number(payload.schemaVersion || 1),
    p_evidence_summary: payload.evidenceSummary || {}, p_evidence_object_path: path,
    p_evidence_sha256: payload.evidenceSha256 || null, p_source_payload: payload
  });
  if (error) throw error;
  // Global retired-evidence cleanup is intentionally not invoked by GR-only work.
  const { data:sheetCourse, error:sheetCourseError } = await db.from("courses").select("course_group").eq("course_id", course).single();
  if (sheetCourseError) throw sheetCourseError;
  const { data:published, error:publishedError } = await db.from("courses").select("published_run_id,public_status").eq("course_id", course).single();
  if (publishedError) throw publishedError;
  const sheetSync = published.published_run_id === data && published.public_status === payload.internalStatus
    ? await queuePublishedGrSync(course, data)
    : { skipped:true, reason:"result_not_published" };
  return { runId: data, courseId: course, automaticPublication: gate.approved, qualityFailures: gate.failures, sheetSync };
}

Deno.serve(async request => {
  const origin = request.headers.get("origin") || "";
  if (origin && !ALLOWED_ORIGINS.has(origin)) return respond(request, 403, { error: "origin_not_allowed" });
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(request) });
  const parts = routeParts(request);
  try {
    if (request.method === "GET" && parts.join("/") === "v1/public/results") {
      return respond(request, 200, { courses: await publicResults() }, "public, max-age=60, stale-while-revalidate=300");
    }
    if (request.method === "GET" && parts[0] === "v1" && parts[1] === "public" && parts[2] === "courses" && parts[4] === "history") {
      const result = await publicHistory(parts[3]);
      return result ? respond(request, 200, result, "no-store") : respond(request, 404, { error: "course_not_found" });
    }
    if (request.method === "GET" && parts[0] === "v1" && parts[1] === "evidence" && parts.length === 4) {
      const result = await evidence(request, parts[2], parts[3]);
      return result ? respond(request, 200, result) : respond(request, 404, { error: "evidence_not_found" });
    }
    if (request.method === "GET" && parts.join("/") === "v1/admin/session") {
      const user = await reviewer(request);
      return respond(request, 200, { reviewer: true, email: user.email, role: user.role }, "private, no-store");
    }
    if (request.method === "GET" && parts.join("/") === "v1/admin/access-users") {
      return respond(request, 200, await listAccessUsers(request), "private, no-store");
    }
    if (request.method === "GET" && parts.join("/") === "v1/admin/results") {
      return respond(request, 200, await listAdminResults(request), "private, no-store");
    }
    if (request.method === "GET" && parts.join("/") === "v1/admin/jobs/overview") {
      return respond(request, 200, await queueOverview(request), "private, no-store");
    }
    if (parts[0]==="v1"&&parts[1]==="admin"&&parts[2]==="jobs"&&parts.length===5){
      if(request.method==="GET"&&parts[4]==="state")return respond(request,200,await workerJobState(request,parts[3]),"private, no-store");
      if(request.method==="POST"&&parts[4]==="cancel-running")return respond(request,200,await cancelRunningJob(request,parts[3]),"private, no-store");
      if(request.method==="POST"&&parts[4]==="stop-running")return respond(request,200,await cancelRunningJob(request,parts[3],true),"private, no-store");
      if(request.method==="POST"&&parts[4]==="resume-stopped")return respond(request,200,await resumeStoppedJob(request,parts[3]),"private, no-store");
    }
    if (request.method === "DELETE" && parts.join("/") === "v1/admin/jobs") {
      return respond(request, 200, await clearQueuedJobs(request), "private, no-store");
    }
    if (request.method === "DELETE" && parts[0] === "v1" && parts[1] === "admin" && parts[2] === "jobs" && parts.length === 4) {
      return respond(request, 200, await cancelQueuedJob(request, parts[3]), "private, no-store");
    }
    if (request.method === "GET" && parts[0] === "v1" && parts[1] === "admin" && parts[2] === "courses" && parts[4] === "history") {
      const result = await adminHistory(request, parts[3]);
      return result ? respond(request, 200, result, "private, no-store") : respond(request, 404, { error:"course_not_found" });
    }
    if (request.method === "GET" && parts[0] === "v1" && parts[1] === "admin" && parts[2] === "evidence" && parts.length === 5) {
      const result = await adminEvidence(request, parts[3], parts[4]);
      return result ? respond(request, 200, result) : respond(request, 404, { error:"evidence_not_found" });
    }
    if (request.method === "POST" && parts[0] === "v1" && parts[1] === "admin" && parts[2] === "results" && parts[4] === "decision") {
      return respond(request, 200, await decideAdminResult(request, parts[3]));
    }
    if (request.method === "POST" && parts.join("/") === "v1/admin/access-users") {
      return respond(request, 200, await saveAccessUser(request));
    }
    if (request.method === "POST" && parts[0] === "v1" && parts[1] === "admin" && parts[2] === "access-users" && parts[4] === "status") {
      return respond(request, 200, await setAccessUserStatus(request, parts[3]));
    }
    if (request.method === "GET" && parts.join("/") === "v1/admin/jobs/stopped") return respond(request,200,await stoppedWorkerJobs(request),"private, no-store");
    if(request.method==="POST"&&parts.join("/")==="v1/admin/catalog/reconcile"){
      await reviewer(request);
      const opts=await request.json();
      if(!["preview","apply"].includes(opts?.mode))return respond(request,400,{error:"invalid_catalog_action"});
      return respond(request,200,await syncCatalog(opts));
    }
    if (request.method === "POST" && parts.join("/") === "v1/admin/jobs/missing") {
      await reviewer(request); const catalog = await syncCatalog();
      const { data, error } = await db.rpc("enqueue_missing_audits", { p_catalog_version: catalog.version });
      if (error) throw error; return respond(request, 202, { queued: data, catalogCount: catalog.count, catalogVersion: catalog.version });
    }
    if (request.method === "POST" && parts.join("/") === "v1/admin/jobs/selected") {
      await reviewer(request);
      const body = await request.json().catch(() => ({}));
      const scope = String(body.scope || "missing").toLowerCase();
      if (scope === "gs") throw Object.assign(new Error("outside_gr_audit_scope"), {status:409});
      const { criteriaMode, semesterCode } = criteriaRequest(body);
      const catalog = await syncCatalog();
      const { data, error } = await db.rpc("enqueue_selected_audits_v2", { p_catalog_version: catalog.version, p_scope: scope, p_criteria_mode:criteriaMode, p_semester_code:semesterCode });
      if (error) throw error;
      return respond(request, 202, { queued: data, catalogCount: catalog.count, retiredCount:catalog.retiredCount, catalogVersion: catalog.version, scope, criteriaMode, semesterCode });
    }
    if (request.method === "POST" && parts.join("/") === "v1/admin/jobs/course") {
      return respond(request, 202, await queueOneCourse(request));
    }
    if (request.method === "POST" && parts.join("/") === "v1/admin/jobs/refresh") {
      await reviewer(request);
      throw Object.assign(new Error("use_gr_selected_queue"), {status:409});
    }
    if (request.method === "POST" && parts.join("/") === "v1/admin/results") {
      return respond(request, 200, await ingestReviewerResult(request));
    }
    if (request.method === "POST" && parts.join("/") === "v1/worker/sheet-sync") {
      await reviewer(request);
      const attempt=await processGrSheetSync();
      return respond(request,200,{...await grSheetOverview(),attempt},"private, no-store");
    }
    if (request.method === "POST" && parts.join("/") === "v1/worker/jobs/claim") {
      const user = await reviewer(request); const data = await claimGrJob(user.email);
      if (!data?.job_id) return respond(request, 200, { job:null });
      return respond(request, 200, { job:data });
    }
    if (request.method === "POST" && parts[0] === "v1" && parts[1] === "worker" && parts[2] === "jobs" && parts[4] === "result") {
      return respond(request, 200, await submitResult(request, parts[3]));
    }
    return respond(request, 404, { error: "route_not_found" });
  } catch (error) {
    console.error(error); return respond(request, Number(error.status || 400), { error: error.message || "request_failed" });
  }
});




