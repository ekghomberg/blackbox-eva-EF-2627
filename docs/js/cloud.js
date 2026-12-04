'use strict';
(() => {
const TW=window.TW=window.TW||{};
const cfg=window.TW_CLOUD||{}, url=(cfg.url||'').replace(/\/$/,''),key=cfg.key||'';
const configured=/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)&&key.startsWith('sb_publishable_');
const role=location.pathname.includes('/lehrer/')?'teacher':'student', storage=role==='teacher'?sessionStorage:localStorage, authKey='tw51:auth:'+role+':'+url;
let session=null, refreshTask=null, course=null, questionCache=null;
const error=(message,status)=>Object.assign(new Error(message),{status});
function read(){try{return JSON.parse(storage.getItem(authKey)||'null')}catch{return null}}
function store(s){session=s;try{if(s)storage.setItem(authKey,JSON.stringify(s));else storage.removeItem(authKey)}catch{throw error('Browserspeicher nicht verfügbar. Bitte normales Browserfenster verwenden.',503)}}
async function request(path,{method='GET',body,token}={}){if(!configured)throw error('Cloud noch nicht eingerichtet.',503);let res;try{res=await fetch(url+path,{method,headers:{apikey:key,...(token?{Authorization:'Bearer '+token}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(12000)})}catch{throw error('Cloud nicht erreichbar.',503)}let data;try{data=await res.json()}catch{data={}}if(!res.ok){const msg=data.msg||data.message||data.error_description||'Anfrage fehlgeschlagen.';throw error(msg,msg.includes('TW_CONFLICT')?409:msg.includes('TW_SESSION')?401:msg.includes('TW_FORBIDDEN')?403:res.status)}return data}
async function sign(path,body){const data=await request('/auth/v1/'+path,{method:'POST',body});if(!data.access_token||!data.refresh_token)throw error('Keine gültige Anmeldung.',401);store({...data,expires_at:Math.floor(Date.now()/1000)+(data.expires_in||3600)});return session}
async function auth(){if(refreshTask)return refreshTask;const refresh=async()=>{session=read();if(!session)throw error('Bitte anmelden.',401);if(session.expires_at>Date.now()/1000+60)return session;try{return await sign('token?grant_type=refresh_token',{refresh_token:session.refresh_token})}catch(e){if([400,401,403].includes(e.status)){store(null);throw error('Sitzung abgelaufen. Bitte Lernbericht sichern.',401)}throw e}};refreshTask=(navigator.locks?navigator.locks.request(authKey,refresh):refresh()).finally(()=>refreshTask=null);return refreshTask}
async function rest(path,method='GET',body){const s=await auth();return request('/rest/v1/'+path,{method,body,token:s.access_token})}
const rpc=(name,body={})=>rest('rpc/'+name,'POST',body);
async function logout(){const s=read();if(s){try{const a=await auth();await request('/auth/v1/logout?scope=local',{method:'POST',token:a.access_token})}catch(e){if(e.status!==401)throw e}}store(null);course=null}
async function questions(){if(!questionCache){const res=await fetch('../module/blackbox/questions.json');if(!res.ok)throw error('Aufgaben fehlen.',503);const {groups}=await res.json();questionCache=Object.fromEntries(groups.flatMap(g=>g.items.map((q,i)=>[g.id+'-'+i,{question:q[0],correct:q[1],choices:q[3]||g.choices,station:g.station,topic:g.topic}])))}return questionCache}
function metrics(s,q){const entries=Object.entries(q), correct=n=>entries.filter(([k,m])=>m.station===n).every(([k,m])=>s.answers[k]===m.correct);return {done:[correct(1),Object.values(s.labs).every(l=>l.records.length>=4&&l.hypothesis.trim()&&l.conclusion.trim()),correct(3),Object.values(s.models).some(m=>m.built&&m.entry.trim()&&m.exit.trim()&&m.process.trim()),correct(5)].map(Boolean),firstCorrect:entries.filter(([k,m])=>s.first[k]===m.correct).length,firstAnswered:Object.keys(s.first).length,currentCorrect:entries.filter(([k,m])=>s.answers[k]===m.correct).length,currentAnswered:Object.keys(s.answers).length}}
const studentRow=r=>({identity:{id:r.id,name:r.name,labVariant:r.lab_variant??0},state:r.state,revision:r.revision});
async function wpAI(body){if(role!=='teacher')throw error('Nur Lehrkräfte.',403);const a=await auth();let res;try{res=await fetch(url+'/functions/v1/tw-wp-ai-review',{method:'POST',headers:{apikey:key,Authorization:'Bearer '+a.access_token,'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',signal:AbortSignal.timeout(105000)})}catch{throw error('KI-Dienst nicht erreichbar.',503)}let data;try{data=await res.json()}catch{throw error('Ungültige KI-Antwort.',502)}if(!res.ok)throw error(data.error||data.message||'KI-Anfrage fehlgeschlagen.',res.status);return data}
TW.cloud={wpAI,configured,hasSession:()=>!!read(),forgetLocal:()=>store(null),setCourse:id=>course=id,metrics,questions};
TW.api=async(path,data)=>{switch(path){
case 'status':return {live:configured};
case 'student/login':{if(!read())await sign('signup',{data:{}});const r=await rpc('tw_join_v53',{p_name:data.name,p_code:data.code});if(!r)throw error('Kurscode ungültig, Kurs geschlossen oder zu viele Versuche.',403);return studentRow(r)}
case 'student/me':{const s=await auth();const r=await rest('tw_students?select=id,name,state,revision,lab_variant&id=eq.'+encodeURIComponent(s.user.id));if(r.length!==1)throw error('Keine aktive Schülersitzung.',401);return studentRow(r[0])}
case 'student/save':return rpc('tw_save',{p_state:data.state,p_revision:data.revision});
case 'student/logout':return logout();
case 'teacher/login':{await sign('token?grant_type=password',{email:data.email,password:data.password});try{await rpc('tw_my_courses')}catch(e){await logout().catch(()=>store(null));throw e}return {ok:true}}
case 'teacher/courses':return rpc('tw_my_courses');
case 'teacher/create':return rpc('tw_create_course_v70',{p_title:data.title,p_module:data.module||'blackbox'});
case 'teacher/setCode':return rpc('tw_set_course_code',{p_course:course,p_code:data.code});
case 'teacher/rotate':return rpc('tw_rotate_code',{p_course:course});
case 'teacher/close':return rpc('tw_set_open',{p_course:course,p_open:data.open});
case 'teacher/deleteCourse':return rpc('tw_delete_course',{p_course:course});
case 'teacher/students':{const q=await questions();if(!course)return {students:[],questions:q};const r=await rest('tw_students?select=id,name,state,revision,updated_at,lab_variant&course_id=eq.'+encodeURIComponent(course)+'&order=name.asc,id.asc&limit=1000');return {students:r.map(x=>({...x,updated:Date.parse(x.updated_at)/1000,metrics:metrics(x.state,q)})),questions:q}}
case 'teacher/grades':return rpc('tw_grade_list',{p_course:course});
case 'teacher/weights':return rpc('tw_grade_weights',{p_course:course,p_weights:data.weights,p_version:data.version});
case 'teacher/gradeSave':return rpc('tw_grade_save',{p_course:course,p_student:data.id,p_manual:data.manual,p_model:data.model,p_feedback:data.feedback,p_revision:data.revision,p_settings:data.settings,p_version:data.version,p_publish:data.publish});
case 'teacher/gradeWithdraw':return rpc('tw_grade_withdraw',{p_course:course,p_student:data.id,p_version:data.version});
case 'student/grade':return rpc('tw_grade_my');
case 'student/module':return rpc('tw_student_module');
case 'wp/detail':return rpc('tw_wp_detail',{p_student:data?.id||null});
case 'wp/list':return rpc('tw_wp_list',{p_course:course});
case 'wp/save':return rpc('tw_wp_save',{p_state:data.state,p_revision:data.revision});
case 'wp/photoAdd':return rpc('tw_wp_photo_add',{p_phase:data.phase,p_caption:data.caption,p_jpeg:data.jpeg,p_revision:data.revision});
case 'wp/photoDelete':return rpc('tw_wp_photo_delete',{p_photo:data.id,p_revision:data.revision});
case 'wp/grade':return rpc('tw_wp_grade',{p_course:course,p_student:data.id,p_points:data.points,p_feedback:data.feedback,p_project_revision:data.projectRevision,p_revision:data.revision,p_publish:data.publish});
case 'wp/withdraw':return rpc('tw_wp_withdraw',{p_course:course,p_student:data.id,p_revision:data.revision});
case 'teacher/delete':return rpc('tw_delete_student',{p_id:data.id,p_course:course});
case 'logic/join':{if(!read())await sign('signup',{data:{}});return rpc('logic_join',{p_name:data.name,p_code:data.code})}
case 'logic/studentDashboard':return rpc('logic_student_dashboard',{p_course:data.course||null});
case 'logic/gradeMy':return rpc('logic_grade_my',{p_course:data.course||null});
case 'logic/start':return rpc('logic_start',{p_lesson:data.lesson});
case 'logic/submit':return rpc('logic_submit',{p_assignment:data.assignment,p_answers:data.answers});
case 'logic/xpQuestion':return rpc('logic_xp_question',{p_level:data.level,p_station:data.station,p_course:data.course});
case 'logic/xpAnswer':return rpc('logic_xp_answer',{p_level:data.level,p_station:data.station,p_answer:data.answer,p_course:data.course});
case 'logic/trainingSolution':return rpc('logic_training_solution',{p_level:data.level,p_activity:data.activity,p_course:data.course,p_response:data.response});
case 'logic/trainingCheck':return rpc('logic_training_check',{p_level:data.level,p_activity:data.activity,p_course:data.course,p_response:data.response});
case 'logic/teacherMaterial':if(role!=='teacher')throw error('Nur Lehrkräfte.',403);return rpc('logic_teacher_material',{p_course:data.course,p_activity:data.activity});
case 'logic/courses':return rpc('logic_courses');
case 'logic/createCourse':return rpc('logic_create',{p_title:data.title,p_code:data.code});
case 'logic/manage':return rpc('logic_manage',{p_course:data.course,p_code:data.code,p_levels:data.levels,p_open:data.open});
case 'logic/createLesson':return rpc('logic_lesson_create_v2',{p_course:data.course,p_title:data.title,p_date:data.date,p_level:data.level,p_competencies:data.competencies,p_weight:data.weight});
case 'logic/lessonOpen':return rpc('logic_lesson_set_open',{p_lesson:data.lesson,p_open:data.open});
case 'logic/overview':return rpc('logic_overview',{p_course:data.course});
case 'logic/attemptDetail':return rpc('logic_attempt_detail',{p_lesson:data.lesson,p_student:data.student});
case 'logic/review':return rpc('logic_review',{p_lesson:data.lesson,p_student:data.student,p_grade:data.grade,p_publish:data.publish,p_feedback:data.feedback});
case 'teacher/logout':return logout();
default:throw error('Unbekannte Schnittstelle.',404)}};
})();
