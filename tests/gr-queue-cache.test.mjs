import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const src=readFileSync(process.argv[2]||'supabase/functions/api/index.ts','utf8');
const chunk=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)));
const code=chunk('function parseCsv(','function isSoloSpecialInstructorCourse')+chunk('function parseGrPublicCatalog(','function catalogIdentity(')+chunk('async function claimGrJob(','async function assertGrCourse(');
const url='https://dlearning.spu.ac.th/course/view.php?id=111';
const csv='group,courseCode,credits,courseProfile,courseName,faculty,instructors,teacherType,courseLink\nGR,ABC123,3(3),691GR-ABC123(T),Test,F,X,A,'+url;
let cache=null,calls=0,mode='ok',writes=[],timeouts=[];
const db={from(t){let q={};return new Proxy(q,{get(o,k){
 if(k==="error"||k==="then")return undefined;if(k==='maybeSingle')return async()=>({data:t==='gr_catalog_cache'?cache:{course_id:'111',job_id:'one',criteria_mode:'legacy_12569'}});
 return function(v){if(k==='upsert')cache=v;if(k==='update')writes.push(v.status);return this}
}})}};
const fetch=async()=>{calls++;if(mode==='down'||mode==='retry'&&calls===1)throw Error('timeout');return new Response(mode==='bad'?'invalid':csv,{status:mode==='500'?500:200})};
const {claim,read,live}=Function('db','fetch','AbortSignal','setTimeout',`
const GR_PUBLIC_CATALOG_URL="mock",grCourseIds=async()=>['111'],loadGrCourseForJob=async()=>({course_code:'ABC123',course_url:'${url}',course_credits:3}),resolveLegacyCourseContext=async()=>({credits:3,profile:'691GR-ABC123(T)'});
${code}
return {claim:claimGrJob,read:recentGrCatalog,live:fetchCurrentGrCatalog}`)(db,fetch,{timeout:t=>timeouts.push(t)},fn=>fn());
mode='retry';await claim();assert.equal(calls,2);assert.deepEqual(writes,['running']);assert(timeouts.includes(30000));assert(!JSON.stringify(cache).includes('instructors'));
mode='down';await claim();assert.equal(calls,2);assert.deepEqual(writes,['running','running']);writes=[];
for(const age of [300001,-10000]){cache.observed_at=new Date(Date.now()-age).toISOString();assert.equal(await read(),null)}
await assert.rejects(claim(),{status:503});assert.deepEqual(writes,[]);
cache.observed_at=new Date().toISOString();const saved=structuredClone(cache);cache.entries[0].courseLink=url+'2';await assert.rejects(claim(),{status:503});assert.deepEqual(writes,[]);
cache=saved;mode='500';await assert.rejects(live(false),{status:503});mode='bad';await assert.rejects(live(false),{status:422});
mode='ok';const before=calls;await live(false);await live(false);assert.equal(calls,before+2);assert.equal(cache,saved);
cache.entries.push(cache.entries[0]);assert.equal(await read(),null);
assert.equal(src.match(/await fetchCurrentGrCatalog\(false\)/g).length,2);
console.log('PASS retry, 30s, minimal cache, hit, expiry, skew, failure, miss, no cancellation, 5xx, malformed, independent reads, duplicate IDs');
