const KEY='falcon-planner-v2',MAXU=24,DAYS=['M','T','W','TH','F','S'],DN=['Mon','Tue','Wed','Thu','Fri','Sat'],
DFULL=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],DL=['M','T','W','Th','F','S'],
SN=['1st semester','2nd semester','Mid-year term'],HH=52,HRS=Array.from({length:29},(_,i)=>7+i/2),
TABS=[['schedule','Schedule'],['planner','Planner'],['curriculum','Curriculum']],
FAM=['#1F3FB0','#0E6E8E','#2F5D8C','#0F5257','#14307A','#5A6480','#356FB8','#1B2436'];
const SVG=(p,s=20)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const NI={schedule:SVG('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>'),planner:SVG('<path d="M12 3 2 8l10 5 10-5-10-5z"/><path d="m2 16 10 5 10-5M2 12l10 5 10-5"/>'),curriculum:SVG('<path d="M9 6h11M9 12h11M9 18h11"/><path d="m3 6 1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17"/>')};
const I_SUN=SVG('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
I_MOON=SVG('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'),I_BK=SVG('<path d="M21 8v13H3V8M1 3h22v5H1zM10 12h4"/>'),
XI=SVG('<path d="M18 6 6 18M6 6l12 12"/>',18),CHK=SVG('<path d="m5 12 5 5L20 7"/>',14),CHEV=SVG('<path d="m6 9 6 6 6-6"/>'),
LOCK=SVG('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',12);
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let S,tab,view=innerWidth<720?'list':'grid',filter='',pf='avail',sf='all',cq='',openY=null,opener=null,undoSnap=null,DLC=null,tgt=null,cmp=false,BL=[],FM=new Map(),bkData=null;

/* ---------- text ---------- */
const SMALL=new Set(['and','of','the','in','for','to','with','by','as','a','an','at','on']),UP=new Set(['IT','PC','3D','QA']);
function cap(s){return String(s||'').toLowerCase().split(/(\s+)/).map((w,i)=>{if(!w.trim())return w;const W=w.toUpperCase();if(UP.has(W.replace(/[^A-Z0-9]/g,'')))return W;if(i>0&&SMALL.has(w))return w;return w.replace(/(^|[:(/.&-])([a-z])/g,(m,a,b)=>a+b.toUpperCase())}).join('')}
const fmt=h=>{const H=Math.floor(h),m=Math.round((h-H)*60);return`${(H+11)%12+1}:${String(m).padStart(2,'0')}${H<12?'am':'pm'}`};
const dur=m=>m<60?`${m} min`:`${Math.floor(m/60)} h${m%60?` ${m%60} min`:''}`;
const plural=(n,w)=>`${n} ${w}${n==1?'':'s'}`;

/* ---------- parsing ---------- */
function tm(s){const m=/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i.exec(s||'');if(!m)return NaN;let h=+m[1],n=+(m[2]||0),p=(m[3]||'').toUpperCase();if(p=='PM'&&h<12)h+=12;if(p=='AM'&&h==12)h=0;if(!p&&h<7)h+=12;return h+n/60}
function parseTime(s){const p=(s||'').split(/\s*[-–]\s*|\s+to\s+/i);return[tm(p[0]),tm(p[1])]}
function parseDays(s){return String(s||'').toUpperCase().replace(/MON/g,'M').replace(/TUE/g,'T').replace(/WED/g,'W').replace(/THU/g,'TH').replace(/FRI/g,'F').replace(/SAT/g,'S').match(/TH|M|T|W|F|S/g)||[]}
function parseCur(t){const rows=[],bad=[],seen=new Set(),tt={},meta={};let yr=1,sem=1,last='';
  t.split(/\r?\n/).forEach((raw,n)=>{const l=raw.trim();if(!l)return;let m;
    if(m=/^(first|second|third|fourth|fifth)\s+year,?\s*(.*)$/i.exec(l)){yr=['first','second','third','fourth','fifth'].indexOf(m[1].toLowerCase())+1;sem=/1st/i.test(m[2])?1:/2nd/i.test(m[2])?2:3;return}
    if(/^total units/i.test(l)){const k=/(\d+)/.exec(l);if(k)tt[yr+'-'+sem]=+k[1];return}
    if(/^curriculum year/i.test(l)){const k=/(\d{4})/.exec(l);if(k)meta.cy=k[1];return}
    if(/^(b\.?\s?s\.|bachelor)/i.test(l)){meta.prog=l;return}
    if(/^(subj no|electives)/i.test(l))return;
    let r;if(m=/^(\d+)\s+([A-Z]{2,}\d+[A-Z]?)\s+(.+?)\s+(\d{1,2})(?:\s+(\d{4,}(?:[,\s]+\d{4,})*))?$/i.exec(l))r={id:m[1],code:m[2].toUpperCase(),name:m[3].trim(),units:+m[4],pre:(m[5]||'').split(/\D+/).filter(Boolean),el:0};
    else if(m=/^(\d{3,})\s*([A-Z]{2,}\d{2,}[A-Z]?)\s*(.*)$/i.exec(l)){const c=m[2].toUpperCase();r={id:m[1],code:c,name:m[3].trim()||c,units:/L$/.test(c)?1:/\bLEC$/i.test(m[3])?2:3,pre:[],el:1,slot:last}}
    if(!r)return bad.push({n:n+1,t:l});if(seen.has(r.id))return;seen.add(r.id);r.yr=yr;r.sem=sem;if(!r.el)last=r.id;rows.push(r)});
  fixU(rows);return{rows,bad,tt,meta}}
function isTS(c){return!c.el&&/^IT PROFESSIONAL TRACK/i.test(c.name||'')}
function trk(c,rows=S.cur){const g=rows.filter(x=>x.el&&x.slot===c.slot);return/^ITNDS/.test(c.code)?[3]:/^ITGD/.test(c.code)?[2]:/^ITCED/.test(c.code)?(g.some(x=>/^ITGD/.test(x.code))?[1]:[1,2]):[]}
function fixU(rows){rows.filter(isTS).forEach(sl=>[1,2,3].forEach(t=>{const e=rows.filter(x=>x.el&&x.slot===sl.id&&trk(x,rows).includes(t));if(e.length==1)e[0].units=3}))}
function parseSch(t){const k=t.split(/\t|\r?\n/).map(x=>x.trim()).filter(Boolean),out=[];
  k.forEach((x,i)=>{const m=/^([A-Z0-9]+)\s*:\s*(.+?)\s*\((\d+)\)$/i.exec(x);if(!m)return;
    const s=/^([A-Za-z]+)\s+(\d{1,2}:\d{2}\s*(?:[AP]M)?)\s*[-–]\s*(\d{1,2}:\d{2}\s*(?:[AP]M)?)\s*(.*)$/i.exec(k[i+1]||'');
    out.push({id:m[3],code:m[1].toUpperCase(),name:m[2],section:k[i-1]||'',days:s?parseDays(s[1]):[],start:s?tm(s[2]):NaN,end:s?tm(s[3]):NaN,room:s?s[4]:'',units:parseFloat(k[i+2])||0})});return out}

/* ---------- state ---------- */
function snap30(h){return Math.min(21,Math.max(7,Math.round(h*2)/2))}
function blank(){return{cur:[],tt:{},meta:{},status:{},sched:[],plans:{A:[],B:[],C:[]},plan:'A',theme:null,track:0}}
function seed(){const{rows,tt}=parseCur(SAMPLE_CUR),sched=parseSch(SAMPLE_SCH),status={};sched.forEach(x=>{if(rows.some(c=>c.id==x.id))status[x.id]='enr'});return{...blank(),cur:rows,tt,meta:{prog:'B.S. INFORMATION TECHNOLOGY',cy:'2026'},status,sched}}
function norm(o){if(!o||!Array.isArray(o.cur))throw new Error('bad');let last='';
  o.cur.forEach(c=>{if(!Array.isArray(c.pre))c.pre=[];if(!c.el)last=c.id;else if(c.slot==null)c.slot=last});fixU(o.cur);
  o.tt=o.tt||{};o.meta=o.meta||{};o.status=o.status||{};o.sched=Array.isArray(o.sched)?o.sched.map(x=>({...x,start:x.start==null?NaN:+x.start,end:x.end==null?NaN:+x.end,days:Array.isArray(x.days)?x.days:[]})):[];
  o.plans=o.plans||{};['A','B','C'].forEach(k=>{o.plans[k]=(Array.isArray(o.plans[k])?o.plans[k]:[]).filter(p=>p&&p.id).map(p=>{if(Array.isArray(p.days))return{id:p.id,days:p.days,s:p.s??null,e:p.e??null};const[s,e]=parseTime(p.t||'');return{id:p.id,days:parseDays(p.d||''),s:isNaN(s)?null:snap30(s),e:isNaN(e)?null:snap30(e)}})});
  if(!['A','B','C'].includes(o.plan))o.plan='A';o.track=+o.track||0;if(!['dark','light'].includes(o.theme))o.theme=null;return o}
function load(){try{const j=localStorage.getItem(KEY);if(j)return norm(JSON.parse(j))}catch(e){}return seed()}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
function snap(){undoSnap=JSON.stringify(S)}
function undo(){if(!undoSnap)return;S=norm(JSON.parse(undoSnap));undoSnap=null;openY=null;save();render();toast('Undone.')}
function prune(){Object.keys(S.status).forEach(i=>{if(!C(i))delete S.status[i]});['A','B','C'].forEach(k=>S.plans[k]=S.plans[k].filter(p=>C(p.id)))}

/* ---------- prerequisite engine ---------- */
const C=id=>S.cur.find(s=>s.id===id),lbl=id=>C(id)?C(id).code:'#'+id,inSch=id=>S.sched.some(x=>x.id===id);
const pair=sl=>S.track?S.cur.filter(x=>x.el&&x.slot===sl.id&&trk(x).includes(S.track)):[];
const derived=sl=>isTS(sl)?pair(sl):S.cur.filter(x=>x.el&&x.slot===sl.id);
const kids=sl=>isTS(sl)&&!S.track?S.cur.filter(x=>x.el&&x.slot===sl.id):derived(sl);
function st(id){const own=S.status[id];if(own=='done')return'done';const c=C(id);if(c&&!c.el){const o=derived(c);if(o.length){if(isTS(c)?o.every(x=>S.status[x.id]=='done'):o.some(x=>S.status[x.id]=='done'))return'done';if(o.some(x=>S.status[x.id]=='enr'))return'enr'}}return own||''}
const hid=e=>!!e&&e.el&&!!S.track&&isTS(C(e.slot)||{})&&!trk(e).includes(S.track);
function setDone(c,on){if(on){S.status[c.id]='done';if(isTS(c))pair(c).forEach(x=>S.status[x.id]='done')}else[c,...(c.el?[]:kids(c))].forEach(x=>{if(S.status[x.id]=='done'){if(inSch(x.id))S.status[x.id]='enr';else delete S.status[x.id]}})}
const pre=id=>(C(id)?.pre||[]).filter(C).filter(p=>!hid(C(p))),unres=id=>(C(id)?.pre||[]).filter(p=>!C(p)),unmet=id=>pre(id).filter(p=>st(p)!=='done');
function state(id){const u=unmet(id);return!u.length?'ready':u.every(p=>st(p)==='enr')?'pending':'locked'}
function anc(id,s=new Set()){pre(id).forEach(p=>{if(!s.has(p)){s.add(p);anc(p,s)}});return s}
function dep(id,m){if(id in m)return m[id];m[id]=0;const p=pre(id);return m[id]=p.length?1+Math.max(...p.map(x=>dep(x,m))):0}
function prog(){const T={};S.cur.forEach(c=>{const k=c.yr+'-'+c.sem,t=T[k]??={calc:0,done:0,enr:0};if(!c.el){t.calc+=c.units;const v=st(c.id);if(v=='done')t.done+=c.units;if(v=='enr')t.enr+=c.units}});
  Object.keys(T).forEach(k=>{const t=T[k];t.tot=(S.tt&&S.tt[k])||t.calc;t.got=Math.min(t.tot,t.done);t.enr=Math.min(t.enr,t.tot-t.got)});
  const v=Object.values(T),tot=v.reduce((a,t)=>a+t.tot,0),got=v.reduce((a,t)=>a+t.got,0),enr=v.reduce((a,t)=>a+t.enr,0);return{T,tot,got,enr,pc:tot?Math.round(got/tot*100):0}}
function termKeys(){return[...new Set(S.cur.map(c=>c.yr+'-'+c.sem))].sort((a,b)=>{const[x,y]=a.split('-').map(Number),[p,q]=b.split('-').map(Number);return x-p||y-q})}
const tname=k=>{const[y,s]=k.split('-').map(Number);return`Year ${y}, ${SN[s-1].toLowerCase()}`};
function curTerm(){const n={};S.cur.forEach(c=>{if(!c.el&&st(c.id)=='enr'){const k=c.yr+'-'+c.sem;n[k]=(n[k]||0)+1}});const ks=termKeys().filter(k=>n[k]);return ks.filter(k=>n[k]>=2).pop()||ks.pop()||null}
function nextTerm(){const ks=termKeys(),c=curTerm();if(c)return ks[ks.indexOf(c)+1]||c;return ks.find(k=>S.cur.some(x=>!x.el&&x.yr+'-'+x.sem==k&&!st(x.id)))||ks[0]}
const chip=id=>`<span class="chip ${st(id)}" title="${esc(cap(C(id)?.name)||'Not in your curriculum')}">${esc(lbl(id))}</span>`;
const nd=(id,t)=>`<div class="nd ${t?'tg':st(id)}"><b>${esc(lbl(id))}</b><span>${esc(cap(C(id)?.name||'Not in curriculum').slice(0,36))}</span></div>`;

/* ---------- timetable ---------- */
const fam=c=>String(c).replace(/L$/,''),isLab=c=>/\dL$/.test(c);
function col(code){const f=fam(code);if(!FM.has(f))FM.set(f,FAM[FM.size%FAM.length]);return FM.get(f)}
const valid=a=>a.filter(x=>x.days&&x.days.length&&!isNaN(x.start)&&!isNaN(x.end)&&x.end>x.start);
function conflicts(it){it.forEach(x=>x.cf=0);const o=[];for(let i=0;i<it.length;i++)for(let j=i+1;j<it.length;j++){const a=it[i],b=it[j],d=a.days.filter(x=>b.days.includes(x));if(d.length&&a.start<b.end&&b.start<a.end){o.push(`${a.code} and ${b.code} overlap on ${d.map(x=>DN[DAYS.indexOf(x)]).join(', ')}, ${fmt(Math.max(a.start,b.start))} to ${fmt(Math.min(a.end,b.end))}.`);a.cf=b.cf=1}}return o}
const warn=(t,l)=>`<div class="warn" role="alert"><b>${t}</b><ul>${l.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`;
function grid(it,now){if(!it.length)return'';conflicts(it);
  const lo=Math.max(7,Math.floor(Math.min(...it.map(x=>x.start)))),hi=Math.min(22,Math.max(lo+4,Math.ceil(Math.max(...it.map(x=>x.end))))),td=(new Date().getDay()+6)%7;
  let h=`<div class="gw"><div class="gr" data-lo="${lo}" data-hi="${hi}" role="group" aria-label="Weekly timetable"><div class="gh"></div>`+DN.map((d,i)=>`<div class="gh ${now&&i==td?'tdy':''}">${now&&i==td?`<b>${d}</b>`:d}</div>`).join('')+'<div class="gt">'+Array.from({length:hi-lo},(_,i)=>`<div>${fmt(lo+i).replace(':00','')}</div>`).join('')+'</div>';
  DAYS.forEach((d,di)=>{h+=`<div class="gd ${now&&di==td?'tdy':''}" style="height:${(hi-lo)*HH}px">`+it.filter(x=>x.days.includes(d)).map(x=>{const i=BL.push(x)-1,ht=(x.end-x.start)*HH-3,sh=ht<64;
    return`<button class="bl ${isLab(x.code)?'lab':''} ${x.cf?'cf':''} ${sh?'tight':''}" style="top:${(x.start-lo)*HH+1}px;height:${ht}px;--c:${col(x.code)}" onclick="showCls(${i})" aria-label="${esc(`${x.code} ${cap(x.name)}, ${DFULL[di]} ${fmt(x.start)} to ${fmt(x.end)}${x.room?', room '+x.room:''}${x.cf?', overlaps another class':''}`)}"><b>${esc(x.code)}</b>${x.room?`<span>${esc(x.room)}</span>`:''}${sh?'':`<span>${fmt(x.start)}–${fmt(x.end)}</span>`}</button>`}).join('')+(now&&di==td?'<div class="nowl" hidden aria-hidden="true"></div>':'')+'</div>'});
  return h+`</div></div><p class="lgd"><span><i></i>Lecture</span><span><i class="lb2"></i>Lab</span>${it.some(x=>x.cf)?'<span><i class="cf2"></i>Overlap</span>':''}<span>Select a class for details.</span></p>`}
function placeNow(){const g=$('.gr[data-lo]'),n=$('.nowl');if(!g||!n)return;const d=new Date(),h=d.getHours()+d.getMinutes()/60,lo=+g.dataset.lo,hi=+g.dataset.hi;if(h<lo||h>hi){n.hidden=true;return}n.hidden=false;n.style.top=((h-lo)*HH)+'px'}
function list(it){conflicts(it);return DAYS.map((d,di)=>{const r=it.filter(x=>x.days.includes(d)).sort((a,b)=>a.start-b.start);if(!r.length)return'';
  return`<section class="ld" aria-label="${DFULL[di]}"><h3>${DFULL[di]}</h3>`+r.map(x=>{const i=BL.push(x)-1;return`<button class="li" onclick="showCls(${i})"><span class="lt">${fmt(x.start)}<br><span class="mut">${fmt(x.end)}</span></span><span class="lb"><span><i class="sw ${isLab(x.code)?'lab':''}" style="--c:${col(x.code)}"></i><b>${esc(x.code)}</b>${x.cf?' <span class="tag locked">Overlap</span>':''}</span><span>${esc(cap(x.name))}</span><span class="mut">${esc(x.room||'Room not set')}${x.section?' · Section '+esc(x.section):''}</span></span></button>`}).join('')+'</section>'}).join('')}
function showCls(i){const x=BL[i];if(!x)return;opener=document.activeElement;const c=C(x.id),pl=!x.room&&!x.section;
  $('#dc').innerHTML=`<header class="dh"><div><p class="eyebrow">${isLab(x.code)?'Laboratory':'Lecture'}${pl?' · Plan '+S.plan:''}</p><h2 id="dt">${esc(x.code)}</h2></div><button class="ic" onclick="closeDlg()" aria-label="Close">${XI}</button></header>
  <p style="font-size:17px">${esc(cap(x.name||c?.name))}</p>
  <dl class="facts"><div><dt>Days</dt><dd>${x.days.map(d=>DFULL[DAYS.indexOf(d)]).join(', ')}</dd></div><div><dt>Time</dt><dd>${fmt(x.start)}–${fmt(x.end)}</dd></div>${pl?'':`<div><dt>Room</dt><dd>${esc(x.room||'Not set')}</dd></div><div><dt>Section</dt><dd>${esc(x.section||'Not set')}</dd></div>`}<div><dt>Units</dt><dd>${x.units||c?.units||'–'}</dd></div><div><dt>Subject no.</dt><dd>${esc(x.id)}</dd></div></dl>
  ${x.cf?'<p class="bad">This class overlaps another one in the same week.</p>':''}
  <footer class="df"><button class="btn alt" onclick="closeDlg()">Close</button></footer>`;openDlg()}

/* ---------- schedule page ---------- */
const hdr=(t,s,a)=>`<header class="ph"><div><h1>${t}</h1>${s?`<p class="lede">${s}</p>`:''}</div>${a?`<div class="row">${a}</div>`:''}</header>`;
function todayHTML(){const it=valid(S.sched);if(!it.length)return'';const d=new Date(),h=d.getHours()+d.getMinutes()/60,di=(d.getDay()+6)%7,on=k=>it.filter(x=>x.days.includes(DAYS[k])).sort((a,b)=>a.start-b.start);
  const todays=di<6?on(di):[],cur=todays.find(x=>x.start<=h&&h<x.end),nx=todays.find(x=>x.start>h);let focus,label,fday=di,pr=null;
  if(cur){focus=cur;label=`Now · ends in ${dur(Math.max(1,Math.round((cur.end-h)*60)))}`;pr=(h-cur.start)/(cur.end-cur.start)}
  else if(nx){focus=nx;label=`Next class · starts in ${dur(Math.max(1,Math.round((nx.start-h)*60)))}`}
  else for(let k=1;k<=7;k++){const dd=(di+k)%7;if(dd<6&&on(dd).length){focus=on(dd)[0];fday=dd;label=`${todays.length?'Done for today · ':''}Next class ${k==1?'tomorrow':DFULL[dd]}`;break}}
  if(!focus)return'';const dl=fday===di?todays:on(fday);
  return`<section class="today" id="today" aria-labelledby="tdh"><div class="tnow"><p class="eyebrow" id="tdh">${label}</p><p class="tcode">${esc(focus.code)}</p><p class="tname">${esc(cap(focus.name))}</p>
  <dl class="facts"><div><dt>Time</dt><dd>${fmt(focus.start)}–${fmt(focus.end)}</dd></div><div><dt>Room</dt><dd>${esc(focus.room||'Not set')}</dd></div>${focus.section?`<div><dt>Section</dt><dd>${esc(focus.section)}</dd></div>`:''}</dl>
  ${pr!=null?`<div class="tprog" role="progressbar" aria-label="Time elapsed in this class" aria-valuenow="${Math.round(pr*100)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pr*100}%"></i></div>`:''}</div>
  <div class="tday"><h2>${fday===di?'Today':DFULL[fday]}${fday===di?` <span class="mut">${DFULL[di]}</span>`:''}</h2><ol>${dl.map(x=>{const s=fday!==di?'':x.end<=h?'past':x===cur?'now':'';return`<li class="${s}"><span class="lt">${fmt(x.start)}</span><span><b>${esc(x.code)}</b> <span class="mut">${esc(x.room||'')}</span></span>${s=='now'?'<span class="tag enr">Now</span>':s=='past'?'<span class="mut" style="font-size:12px">Done</span>':''}</li>`}).join('')}</ol></div></section>`}
function vSchedule(){const it=valid(S.sched),u=S.sched.reduce((a,x)=>a+(+x.units||0),0),skipped=S.sched.length-it.length;
  if(!S.sched.length)return hdr('Class schedule','Your enrolled classes by day and time.')+`<div class="empty"><h2>No schedule yet</h2><p>In the student portal, copy the Enrolled Subjects table and paste it here. Each class shows on a weekly timetable.</p><button class="btn" onclick="imp('sch')">Import schedule</button></div>`;
  it.slice().sort((a,b)=>a.start-b.start).forEach(x=>col(x.code));const cf=conflicts(it);
  return hdr('Class schedule',`${plural(S.sched.length,'class').replace('classs','classes')} · ${u} units`,`<button class="btn alt" onclick="imp('sch')">Import schedule</button>`)+todayHTML()
  +`<div class="bar"><h2 style="margin:0">This week</h2><div class="seg" role="group" aria-label="Layout"><button id="vw-g" aria-pressed="${view=='grid'}" onclick="view='grid';render()">Timetable</button><button id="vw-l" aria-pressed="${view=='list'}" onclick="view='list';render()">List</button></div></div>`
  +(cf.length?warn('Schedule conflict',cf):'')+(skipped?`<p class="note">${plural(skipped,'class').replace('classs','classes')} in your import had no day or time, so ${skipped>1?'they are':'it is'} not on the timetable.</p>`:'')+(view=='grid'?grid(it,1):list(it))}

/* ---------- planner ---------- */
const pu=P=>P.reduce((a,p)=>a+(C(p.id)?.units||0),0);
function pItems(k=S.plan){return S.plans[k].map(p=>({id:p.id,code:lbl(p.id),name:C(p.id)?.name||'',days:p.days,start:p.s??NaN,end:p.e??NaN,room:'',section:'',units:C(p.id)?.units}))}
function pStats(k){return{u:pu(S.plans[k]),n:S.plans[k].length,cf:conflicts(valid(pItems(k))).length}}
function vPlanner(){if(!S.cur.length)return hdr('Next semester planner')+`<div class="empty"><h2>No curriculum yet</h2><p>The planner lists subjects from your curriculum and checks their prerequisites, so import your curriculum first.</p><button class="btn" onclick="go('curriculum')">Go to Curriculum</button></div>`;
  const P=S.plans[S.plan],u=pu(P),it=valid(pItems()),cf=conflicts(it),ks=termKeys(),k=tgt&&ks.includes(tgt)?tgt:nextTerm();P.forEach(p=>col(lbl(p.id)));
  const segs=P.map(p=>{const c=C(p.id);return c?`<i style="flex:${c.units};--c:${col(c.code)}" class="${isLab(c.code)?'lab':''}" title="${esc(c.code)}, ${plural(c.units,'unit')}"></i>`:''}).join('')+(u<MAXU?`<i class="rest" style="flex:${MAXU-u}"></i>`:'');
  return hdr('Next semester planner','Pick subjects from your curriculum. Prerequisites are checked before anything is added.')
  +`<section class="meter" aria-labelledby="mh"><div class="mtop"><div><p class="eyebrow" id="mh">Plan ${S.plan} load</p><p class="big">${u}<span>of ${MAXU} units</span></p><p class="${u>MAXU?'bad':'mut'}" style="margin:0">${u>MAXU?`Over the limit by ${plural(u-MAXU,'unit')}. Remove a subject before enrolling.`:u==MAXU?'At the unit limit.':`${plural(MAXU-u,'unit')} left.`}</p></div>
  <div class="fillc"><div class="fld"><label for="tgt">Plan for</label><select id="tgt" onchange="tgt=this.value">${ks.map(x=>`<option value="${x}" ${x==k?'selected':''}>${tname(x)}</option>`).join('')}</select></div><button class="btn" id="fillb" onclick="fill()">Fill with eligible subjects</button></div></div>
  <div class="ubar ${u>MAXU?'over':''}" role="img" aria-label="${u} of ${MAXU} units used">${segs}</div><p class="hint" style="margin:0">Fill adds subjects you can take up to the chosen term, oldest first, until ${MAXU} units.</p></section>`
  +`<div class="plans" role="group" aria-label="Saved plans">${['A','B','C'].map(x=>{const s=pStats(x);return`<button class="pl" id="pl-${x}" aria-pressed="${S.plan==x}" onclick="S.plan='${x}';save();render()"><span class="pk">Plan ${x}</span><span class="pu"><b>${s.u}</b>units</span><span class="pm">${plural(s.n,'subject')}${s.cf?` · <em>${plural(s.cf,'overlap')}</em>`:''}${s.u>MAXU?' · <em>over limit</em>':''}</span></button>`}).join('')}</div>
  <div class="bar"><button class="btn alt" id="cmpb" aria-expanded="${cmp}" onclick="cmp=!cmp;render()">${cmp?'Hide comparison':'Compare plans'}</button><button class="btn ghost" onclick="clearPlan()" ${P.length?'':'disabled'}>Clear Plan ${S.plan}</button></div>${cmp?cmpHTML():''}`
  +(Object.values(S.status).includes('done')?'':`<p class="note">No subjects are marked completed yet, so most subjects show as locked. <button class="lnk" onclick="go('curriculum')">Mark what you've passed</button></p>`)
  +(cf.length?warn('Time overlap in Plan '+S.plan,cf):'')
  +`<div class="two"><section aria-labelledby="avh"><h2 id="avh">Subjects you can add</h2><div class="srch"><label class="sr" for="q">Search subjects</label><input id="q" type="search" placeholder="Search by code or name" autocomplete="off" value="${esc(filter)}" oninput="filter=this.value;avail()"></div><div id="av"></div></section>
  <section class="pln" aria-labelledby="plh"><h2 id="plh">In Plan ${S.plan}</h2>${P.length?P.map((p,i)=>pRow(p,i)).join(''):`<div class="empty sm"><p>Plan ${S.plan} is empty. Add subjects from the list, or use Fill.</p></div>`}</section></div>`
  +(it.length?`<h2 class="sh">Plan ${S.plan} timetable</h2>`+grid(it,0):'')}
function pRow(p,i){const c=C(p.id),code=lbl(p.id),bad=p.s!=null&&p.e!=null&&p.e<=p.s,opt=(v,ph)=>`<option value="">${ph}</option>`+HRS.map(h=>`<option value="${h}" ${v===h?'selected':''}>${fmt(h)}</option>`).join('');
  const msg=bad?'<p class="bad">End time must be after the start time.</p>':p.days.length&&(p.s==null||p.e==null)?'<p class="hint">Add a start and end time to check for overlaps.</p>':!p.days.length&&(p.s!=null||p.e!=null)?'<p class="hint">Pick at least one day.</p>':'';
  return`<article class="pi"><div class="pih"><i class="sw ${isLab(code)?'lab':''}" style="--c:${col(code)}"></i><div class="pin"><b>${esc(code)}</b> ${esc(cap(c?.name))} <span class="mut">${plural(c?.units||0,'unit')}</span>${c&&isTS(c)?`<small>${S.track?pair(c).map(x=>esc(x.code)).join(' + '):'Track not chosen yet'}</small>`:''}</div><button class="ic" onclick="rmPlan(${i})" aria-label="Remove ${esc(code)} from Plan ${S.plan}">${XI}</button></div>
  <div class="pie"><div class="dt" role="group" aria-label="Days for ${esc(code)}">${DAYS.map((d,j)=>`<button id="d${i}${d}" aria-pressed="${p.days.includes(d)}" aria-label="${DFULL[j]}" onclick="tday(${i},'${d}')">${DL[j]}</button>`).join('')}</div>
  <div class="tsel"><label class="sr" for="s${i}">Start time for ${esc(code)}</label><select id="s${i}" onchange="tset(${i},'s',this.value)" aria-invalid="${bad}">${opt(p.s,'Start')}</select><span class="mut" aria-hidden="true">to</span><label class="sr" for="e${i}">End time for ${esc(code)}</label><select id="e${i}" onchange="tset(${i},'e',this.value)" aria-invalid="${bad}">${opt(p.e,'End')}</select></div></div>${msg}</article>`}
function avail(){const el=$('#av');if(!el)return;const P=S.plans[S.plan].map(p=>p.id),q=filter.trim().toLowerCase(),o={ready:0,pending:1,locked:2};
  const base=S.cur.filter(c=>!c.el&&!st(c.id)&&!P.includes(c.id)&&(c.code+' '+c.name).toLowerCase().includes(q)),n={ready:0,pending:0,locked:0};base.forEach(c=>n[state(c.id)]++);
  const r=base.filter(c=>pf=='all'||(pf=='locked')==(state(c.id)=='locked')).sort((a,b)=>o[state(a.id)]-o[state(b.id)]||a.yr-b.yr||a.sem-b.sem);
  el.innerHTML=`<div class="seg av-f" role="group" aria-label="Filter subjects">${[['avail','Can take',n.ready+n.pending],['locked','Locked',n.locked],['all','All',base.length]].map(([k,l,c])=>`<button id="pf-${k}" aria-pressed="${pf==k}" onclick="pf='${k}';avail()">${l}<span class="ct">${c}</span></button>`).join('')}</div>`
  +(r.map(c=>{const s=state(c.id),u=unmet(c.id).map(lbl).join(', ');return`<article class="sub"><div><b>${esc(c.code)}</b> ${esc(cap(c.name))} <span class="mut">${plural(c.units,'unit')}</span><small>${tname(c.yr+'-'+c.sem)} · ${s=='ready'?(pre(c.id).length?'Prerequisites completed':'No prerequisites'):s=='pending'?`Needs ${esc(u)}, which you're taking now`:`Needs ${esc(u)} first`}${isTS(c)?'<br>'+(S.track?pair(c).map(x=>esc(x.code)).join(' + '):'Choose your track in Curriculum to see its lecture and lab.'):''}</small></div><div class="row">${s=='locked'?`<span class="tag locked">${LOCK}Locked</span>`:s=='pending'?'<span class="tag pending">After this sem</span>':''}<button class="btn sm" onclick="addPlan('${c.id}')" ${s=='locked'?'disabled':''} aria-label="Add ${esc(c.code)} to Plan ${S.plan}">Add</button></div></article>`}).join('')
  ||`<div class="empty sm"><p>${q?`No subjects match "${esc(filter.trim())}".`:pf=='locked'?'No locked subjects.':pf=='avail'?'Nothing you can add right now. Check the Locked list to see what is blocking you.':'Every subject is completed, enrolled or already planned.'}</p></div>`)}
function addPlan(id){const s=state(id);if(s=='locked')return toast(`${lbl(id)} needs ${unmet(id).map(lbl).join(', ')} first.`);S.plans[S.plan].push({id,days:[],s:null,e:null});save();render();toast(s=='pending'?`Added ${lbl(id)}. It needs ${unmet(id).map(lbl).join(', ')}, which you're taking now.`:`Added ${lbl(id)} to Plan ${S.plan}.`)}
function rmPlan(i){snap();const c=lbl(S.plans[S.plan][i].id);S.plans[S.plan].splice(i,1);save();render();toast(`Removed ${c} from Plan ${S.plan}.`,1)}
function clearPlan(){snap();S.plans[S.plan]=[];save();render();toast(`Cleared Plan ${S.plan}.`,1)}
function tday(i,d){const p=S.plans[S.plan][i],has=p.days.includes(d);p.days=DAYS.filter(x=>x==d?!has:p.days.includes(x));save();render()}
function tset(i,k,v){S.plans[S.plan][i][k]=v===''?null:+v;save();render()}
function fill(){const ks=termKeys(),k=tgt&&ks.includes(tgt)?tgt:nextTerm(),ti=ks.indexOf(k),P=S.plans[S.plan],have=new Set(P.map(p=>p.id)),ix=c=>ks.indexOf(c.yr+'-'+c.sem);let u=pu(P);
  const cand=S.cur.filter(c=>!c.el&&!st(c.id)&&!have.has(c.id)&&state(c.id)!='locked'&&ix(c)<=ti).sort((a,b)=>ix(a)-ix(b));snap();const add=[];let skip=0;
  cand.forEach(c=>{if(u+c.units<=MAXU){P.push({id:c.id,days:[],s:null,e:null});u+=c.units;add.push(c)}else skip++});
  if(!add.length){undoSnap=null;return toast(cand.length?`Plan ${S.plan} has no room left under ${MAXU} units.`:`Nothing to add up to ${tname(k)}: everything is completed, enrolled, locked or already planned.`)}
  save();render();const back=add.filter(c=>ix(c)<ti).length;toast(`Added ${plural(add.length,'subject')}${back?`, ${back} from earlier terms`:''}.${skip?` ${skip} more didn't fit.`:''}`,1)}
function cmpHTML(){const ids=[...new Set(['A','B','C'].flatMap(k=>S.plans[k].map(p=>p.id)))].sort((a,b)=>lbl(a).localeCompare(lbl(b)));if(!ids.length)return'<p class="note">All three plans are empty.</p>';
  return`<div class="tw"><table class="cmpt"><caption class="sr">Subjects in each plan</caption><thead><tr><th scope="col">Subject</th>${['A','B','C'].map(k=>`<th scope="col">Plan ${k}</th>`).join('')}</tr></thead><tbody>${ids.map(id=>`<tr><th scope="row"><b>${esc(lbl(id))}</b> <span class="mut">${esc(cap(C(id)?.name))}</span></th>${['A','B','C'].map(k=>S.plans[k].some(p=>p.id===id)?'<td class="y">✓<span class="sr">In plan</span></td>':'<td class="n">–<span class="sr">Not in plan</span></td>').join('')}</tr>`).join('')}</tbody><tfoot><tr><th scope="row">Units</th>${['A','B','C'].map(k=>`<td>${pu(S.plans[k])}</td>`).join('')}</tr><tr><th scope="row">Overlaps</th>${['A','B','C'].map(k=>`<td>${pStats(k).cf}</td>`).join('')}</tr></tfoot></table></div>`}

/* ---------- curriculum ---------- */
const SF=[['all','All'],['rem','Remaining'],['enr','Enrolled'],['done','Completed'],['locked','Locked']];
function rowMatch(c){if(hid(c))return false;const v=st(c.id),q=cq.trim().toLowerCase();if(q&&!(c.code+' '+c.name+' '+c.id).toLowerCase().includes(q))return false;return sf=='all'||(sf=='rem'&&!v)||(sf=='enr'&&v=='enr')||(sf=='done'&&v=='done')||(sf=='locked'&&!v&&state(c.id)=='locked')}
function vCurriculum(){if(!S.cur.length)return hdr('Curriculum')+`<div class="empty"><h2>No curriculum yet</h2><p>In the student portal, copy your curriculum table, including headings like "First Year, 1st Semester", and paste it here.</p><div class="row cen"><button class="btn" onclick="imp('cur')">Import curriculum</button><button class="btn alt" onclick="askSample()">Use the BSIT 2026 sample</button></div></div>`;
  const{T,tot,got,enr,pc}=prog(),ks=termKeys(),yrs=[...new Set(S.cur.map(c=>c.yr))].sort((a,b)=>a-b);if(!openY){const c=curTerm();openY=new Set([c?+c.split('-')[0]:yrs[0]])}
  const groups=yrs.map(y=>{const yk=ks.filter(k=>k.startsWith(y+'-')),ysum=yk.reduce((a,k)=>a+T[k].tot,0);return`<div class="yg" style="flex:${ysum||1}"><div class="tbar">${yk.map(k=>{const t=T[k];return`<div class="tseg" style="flex:${t.tot||1}" title="${tname(k)}: ${t.got} of ${t.tot} units completed${t.enr?`, ${t.enr} in progress`:''}"><i class="d" style="width:${t.tot?t.got/t.tot*100:0}%"></i><i class="e" style="width:${t.tot?t.enr/t.tot*100:0}%"></i></div>`}).join('')}</div><span>Year ${y}</span></div>`}).join('');
  const all=S.cur.filter(c=>!hid(c)),cnt={all:all.length,rem:all.filter(c=>!st(c.id)).length,enr:all.filter(c=>st(c.id)=='enr').length,done:all.filter(c=>st(c.id)=='done').length,locked:all.filter(c=>!st(c.id)&&state(c.id)=='locked').length},flt=sf!='all'||cq.trim();
  return hdr('Curriculum',`${esc(cap(S.meta?.prog||'Your program'))}${S.meta?.cy?` · Curriculum year ${esc(S.meta.cy)}`:''}`,`<button class="btn alt" onclick="imp('st')">Mark several</button><button class="btn alt" onclick="imp('cur')">Import curriculum</button>`)
  +`<section class="prg" aria-labelledby="pgh"><div><p class="eyebrow" id="pgh">Completed</p><p class="pbig">${pc}<span>%</span></p><p class="mut">${got} of ${tot} units${enr?` · ${enr} in progress`:''}</p></div><div><div class="yrow" role="img" aria-label="Progress by year: ${yrs.map(y=>{const yk=ks.filter(k=>k.startsWith(y+'-'));return`Year ${y} ${yk.reduce((a,k)=>a+T[k].got,0)} of ${yk.reduce((a,k)=>a+T[k].tot,0)} units`}).join(', ')}">${groups}</div><ul class="lg2"><li><i class="d"></i>Completed</li><li><i class="e"></i>In progress</li><li><i></i>Remaining</li></ul></div></section>`
  +`<div class="tools"><section class="chkr" aria-labelledby="ckh"><h2 id="ckh">Prerequisite checker</h2><form onsubmit="event.preventDefault();check($('#ck').value)"><label class="sr" for="ck">Subject code</label><input id="ck" list="cl" placeholder="Subject code, e.g. IT328" autocomplete="off"><datalist id="cl">${S.cur.filter(c=>!hid(c)).map(c=>`<option value="${esc(c.code)}">${esc(cap(c.name))}</option>`).join('')}</datalist><button class="btn">Check</button></form><div id="chk" aria-live="polite"><p class="hint">See every subject you need before it, what's still missing, and what it unlocks.</p></div></section>`
  +(S.cur.some(isTS)?`<section class="trk" aria-labelledby="tkh"><h2 id="tkh">Professional track</h2><label class="sr" for="trk">Your track</label><select id="trk" onchange="S.track=+this.value;save();render()"><option value="0" ${!S.track?'selected':''}>Not chosen</option><option value="1" ${S.track==1?'selected':''}>Track 1: mobile and software</option><option value="2" ${S.track==2?'selected':''}>Track 2: game design</option><option value="3" ${S.track==3?'selected':''}>Track 3: network security</option></select><p class="hint">${S.cur.filter(isTS).map(c=>c.code).join(', ')} each count 3 units: one lecture and lab from your track.</p></section>`:'')+'</div>'
  +`<div class="fbar"><div class="seg scroll" role="group" aria-label="Show subjects">${SF.map(([k,l])=>`<button id="sf-${k}" aria-pressed="${sf==k}" onclick="sf='${k}';render()">${l}<span class="ct">${cnt[k]}</span></button>`).join('')}</div><div class="srch"><label class="sr" for="cq">Search curriculum</label><input id="cq" type="search" placeholder="Search code or name" autocomplete="off" value="${esc(cq)}" oninput="cq=this.value;drawYears()"></div><div class="row"><button class="btn ghost sm" id="exa" onclick="openAll(1)" ${flt?'disabled':''}>Expand all</button><button class="btn ghost sm" id="cla" onclick="openAll(0)" ${flt?'disabled':''}>Collapse all</button></div></div><div id="yrs">${yearsHTML()}</div>`}
function drawYears(){const y=$('#yrs');if(y)y.innerHTML=yearsHTML();const f=sf!='all'||cq.trim();['exa','cla'].forEach(i=>{const b=document.getElementById(i);if(b)b.disabled=!!f})}
function yearsHTML(){const{T}=prog(),ks=termKeys(),yrs=[...new Set(S.cur.map(c=>c.yr))].sort((a,b)=>a-b),flt=sf!='all'||cq.trim();let any=false;
  const out=yrs.map(y=>{const terms=[1,2,3].map(s=>{const k=y+'-'+s,r=S.cur.filter(c=>c.yr==y&&c.sem==s&&(!c.el||!C(c.slot)));if(!r.length)return'';
      const rows=r.map(c=>{const kk=kids(c).filter(rowMatch),me=rowMatch(c);if(!me&&!kk.length)return'';return row(c)+kk.map(x=>row(x,1)).join('')}).join('');if(!rows)return'';any=true;
      const q=r.filter(c=>!c.el&&st(c.id)!='enr'),done=q.length&&q.every(c=>st(c.id)=='done');
      return`<section class="term" aria-labelledby="t${k}"><header class="th"><h3 id="t${k}">${SN[s-1]}<span class="mut">${T[k].got} of ${T[k].tot} units</span></h3><div class="row"><button class="btn ghost sm" id="mt${k}" onclick="markTerm(${y},${s})">${done?'Clear term':'Mark term completed'}</button><button class="btn ghost sm" onclick="askUpTo(${y},${s})">Completed up to here</button></div></header>${rows}</section>`}).join('');
    if(!terms)return'';const yk=ks.filter(k=>k.startsWith(y+'-'));
    return`<details class="yr" data-y="${y}" ${flt||openY.has(y)?'open':''} ontoggle="yt(this)"><summary><span class="yh">Year ${y}</span><span class="ys">${yk.reduce((a,k)=>a+T[k].got,0)} of ${yk.reduce((a,k)=>a+T[k].tot,0)} units</span>${CHEV}</summary>${terms}</details>`}).join('');
  return any?out:`<div class="empty sm"><p>No subjects match${cq.trim()?` "${esc(cq.trim())}"`:''}${sf!='all'?` under ${SF.find(x=>x[0]==sf)[1]}`:''}.</p><p style="margin-top:12px"><button class="btn alt" onclick="sf='all';cq='';render()">Show all subjects</button></p></div>`}
function row(c,kid){const z=state(c.id),v=st(c.id),pp=c.pre.filter(p=>!C(p)||!hid(C(p))),u=unmet(c.id).map(lbl).join(', ');
  return`<article class="cr ${kid?'kid':''} ${v}"><button class="ck" id="ck${c.id}" aria-pressed="${v=='done'}" aria-label="${esc(c.code)} completed" onclick="tog('${c.id}')"><span>${CHK}</span></button>
  <div><p class="cl"><b>${esc(c.code)}</b> <span class="cn">${esc(cap(c.name))}</span> <span class="mut">${c.units} u</span>${v=='enr'?' <span class="tag enr">Enrolled</span>':''}${!v&&z=='locked'?` <span class="tag locked" title="Needs ${esc(u)} first">${LOCK}Locked</span>`:''}${c.el?' <span class="tag el">Elective</span>':''}</p>${pp.length?`<p class="cp"><span class="mut">Needs</span> ${pp.map(chip).join('')}</p>`:''}${isTS(c)&&!S.track?'<p class="hint">Choose your track above to list one lecture and lab.</p>':''}</div>
  <button class="btn ghost sm" onclick="checkFrom('${c.id}')" aria-label="Show prerequisite path for ${esc(c.code)}">Path</button></article>`}
function yt(el){if(sf!='all'||cq.trim())return;const y=+el.dataset.y;el.open?openY.add(y):openY.delete(y)}
function openAll(v){const yrs=[...new Set(S.cur.map(c=>c.yr))];openY=new Set(v?yrs:[]);document.querySelectorAll('details.yr').forEach(d=>d.open=!!v)}
function tog(id){const c=C(id);if(!c)return;setDone(c,st(id)!='done');save();render()}
function markTerm(y,s){snap();const r=S.cur.filter(c=>c.yr==y&&c.sem==s&&!c.el&&st(c.id)!='enr'),all=r.length&&r.every(c=>st(c.id)=='done');r.forEach(c=>setDone(c,!all));save();render();toast(all?`Cleared ${tname(y+'-'+s)}.`:`Marked ${tname(y+'-'+s)} completed.`,1)}
function askUpTo(y,s){ask({title:'Mark earlier subjects completed?',body:`Every subject from Year 1 through ${tname(y+'-'+s)} will be marked completed. Subjects you're enrolled in now stay Enrolled.`,ok:'Mark completed',fn:()=>{snap();S.cur.forEach(c=>{if(!c.el&&st(c.id)!='enr'&&(c.yr<y||(c.yr==y&&c.sem<=s)))setDone(c,1)});save();render();toast(`Marked everything through ${tname(y+'-'+s)} completed.`,1)}})}
function checkFrom(id){const i=$('#ck');if(i)i.value=lbl(id);check(id);const b=$('.chkr');if(b)b.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'})}
function check(raw){const q=String(raw).trim().toUpperCase(),el=$('#chk');if(!el)return;const f=S.cur.filter(c=>(c.id===q||c.code===q)&&!hid(c));
  if(!f.length){el.innerHTML=`<p class="bad">${q?`"${esc(q)}" isn't in your curriculum. Check the code, or pick one from the suggestions.`:'Enter a subject code first.'}</p>`;return}
  const c=f.find(x=>st(x.id)!=='done')||f[0],id=c.id,a=[...anc(id)],miss=a.filter(p=>st(p)!=='done'),next=miss.filter(p=>pre(p).every(x=>st(x)==='done')),z=state(id),m={},cols={};
  a.forEach(p=>(cols[dep(p,m)]??=[]).push(p));const kk=Object.keys(cols).sort((x,y)=>x-y),un=unres(id),lead=S.cur.filter(x=>x.pre.includes(id)&&!hid(x)),v=st(id);
  el.innerHTML=`<p><b>${esc(c.code)}</b> ${esc(cap(c.name))} <span class="tag ${v=='done'?'ready':v=='enr'?'enr':z}">${v=='done'?'Completed':v=='enr'?'Enrolled':z=='ready'?'You can take this':z=='pending'?'After this semester':'Locked'}</span></p>
  ${a.length?`<div class="path">${kk.map(k=>`<div class="pc">${cols[k].map(p=>nd(p)).join('')}</div><div class="ar" aria-hidden="true">→</div>`).join('')}<div class="pc">${nd(id,1)}</div></div>`:''}
  <p style="margin-top:6px">${a.length?(miss.length?`Still needed: ${miss.map(chip).join('')}${next.length?`<br>Start with: ${next.map(chip).join('')}`:''}`:'All prerequisites are completed.'):'No prerequisites.'}</p>
  ${un.length?`<p class="hint">Subject no. ${un.map(esc).join(', ')} is listed as a prerequisite but isn't in your curriculum, so it isn't checked here. Confirm it with the registrar.</p>`:''}${lead.length?`<p style="margin-top:6px">Unlocks: ${lead.map(x=>chip(x.id)).join('')}</p>`:''}`}
function askSample(){ask({title:'Load the sample data?',body:'This loads the BSIT 2026 curriculum and a sample schedule, and replaces your marks and plans. You can undo it right after.',ok:'Load sample',danger:1,fn:()=>{snap();const th=S.theme;S=seed();S.theme=th;openY=null;save();render();toast('Sample loaded.',1)}})}
function askClear(){ask({title:'Delete everything?',body:'Your curriculum, schedule, marks and all three plans will be removed from this browser. You can undo it right after.',ok:'Delete everything',danger:1,fn:()=>{snap();const th=S.theme;S=blank();S.theme=th;openY=null;save();render();toast('Everything deleted.',1)}})}

/* ---------- dialogs ---------- */
function openDlg(){const d=$('#dlg');if(!d.open)d.showModal()}
function closeDlg(){const d=$('#dlg');if(d.open)d.close()}
function ask(o){opener=document.activeElement;$('#dc').innerHTML=`<header class="dh"><h2 id="dt">${o.title}</h2></header><p>${o.body}</p><footer class="df"><button class="btn alt" onclick="closeDlg()">Cancel</button><button class="btn ${o.danger?'danger':''}" id="aok">${o.ok}</button></footer>`;$('#aok').onclick=()=>{closeDlg();o.fn()};openDlg();$('#aok').focus()}
const IM={cur:['Import curriculum','In the student portal, open your curriculum, select the whole table including headings like "First Year, 1st Semester", copy it, and paste it here.','First Year, 1st Semester\n290009\tIT116\tFUNDAMENTALS OF PROGRAMMING LEC\t2\nFirst Year, 2nd Semester\n290013\tIT125\tCOMPUTER PROGRAMMING 1 LEC\t2\t290009','Import curriculum','Paste to see what will be imported.'],
  sch:['Import schedule','In the student portal, copy the Enrolled Subjects table and paste it here.','29221\nIT218 : MULTIMEDIA TECHNOLOGY LEC (290021)\nTF 16:00-17:00 SV216\n2','Import schedule','Paste to see the classes found.'],
  st:['Mark several subjects','Paste subject codes or subject numbers, separated by spaces, commas or new lines.','IT115, IT115L, 290009','Update subjects','Codes shared by more than one subject, like IT401, update all of them. Use the subject number to pick one.']};
function imp(k){opener=document.activeElement;const t=IM[k];
  $('#dc').innerHTML=`<header class="dh"><h2 id="dt">${t[0]}</h2><button class="ic" onclick="closeDlg()" aria-label="Close">${XI}</button></header><p class="mut">${t[1]}</p><label class="sr" for="ta">Paste here</label><textarea id="ta" placeholder="${esc(t[2])}" oninput="pv('${k}')"></textarea>${k=='st'?'<div class="row"><label for="ss">Mark them as</label><select id="ss"><option value="done">Completed</option><option value="enr">Enrolled</option><option value="">Remaining</option></select></div>':''}<div id="pvw" class="pvw" aria-live="polite"><p class="hint">${t[4]}</p></div><footer class="df"><button class="btn alt" onclick="closeDlg()">Cancel</button><button class="btn" id="go" disabled onclick="doImp('${k}')">${t[3]}</button></footer>`;openDlg();$('#ta').focus()}
function matchCodes(v){const ids=new Set(),miss=[];v.toUpperCase().split(/[\s,;]+/).filter(Boolean).forEach(x=>{const f=S.cur.filter(c=>c.id===x||c.code===x);f.length?f.forEach(c=>ids.add(c.id)):miss.push(x)});return{ids,miss}}
function pv(k){const v=$('#ta').value,o=$('#pvw'),go=$('#go');if(!v.trim()){o.innerHTML=`<p class="hint">${IM[k][4]}</p>`;go.disabled=true;return}
  if(k=='cur'){const r=parseCur(v),n=r.rows.length;go.disabled=!n;if(!n){o.innerHTML=`<p class="bad">No subjects found. Rows need a subject number, code, description and units, under a heading like "First Year, 1st Semester".</p>${r.bad[0]?`<p class="hint">Line ${r.bad[0].n} wasn't recognized: ${esc(r.bad[0].t.slice(0,70))}</p>`:''}`;return}
    const ts=new Set(r.rows.map(c=>c.yr+'-'+c.sem)),u=Object.values(r.tt).reduce((a,b)=>a+b,0)||r.rows.filter(c=>!c.el).reduce((a,c)=>a+c.units,0),keep=r.rows.filter(c=>S.status[c.id]).length,ne=r.rows.filter(c=>c.el).length;
    o.innerHTML=`<p class="ok">Found ${plural(n-ne,'subject')} in ${plural(ts.size,'term')}, ${u} units${ne?`, plus ${plural(ne,'elective option')}`:''}.</p>${r.bad.length?`<p class="hint">Skipped ${plural(r.bad.length,'line')} that didn't look like subjects: ${r.bad.slice(0,3).map(b=>`line ${b.n} "${esc(b.t.slice(0,40))}"`).join(', ')}${r.bad.length>3?', …':''}</p>`:''}<p class="hint">This replaces your current curriculum.${keep?` Your marks on ${plural(keep,'matching subject')} are kept.`:''}</p>`}
  if(k=='sch'){const r=parseSch(v);go.disabled=!r.length;if(!r.length){o.innerHTML='<p class="bad">No classes found. Each class needs a line like: IT218 : MULTIMEDIA TECHNOLOGY LEC (290021)</p>';return}
    const nt=r.filter(x=>!valid([x]).length).length;
    o.innerHTML=`<p class="ok">Found ${plural(r.length,'class').replace('classs','classes')}, ${r.reduce((a,x)=>a+x.units,0)} units.</p><ul class="pvl">${r.map(x=>`<li><b>${esc(x.code)}</b><span>${valid([x]).length?`${x.days.map(d=>DL[DAYS.indexOf(d)]).join('')} ${fmt(x.start)}–${fmt(x.end)}`:'<span class="bad" style="margin:0">No day or time found</span>'}</span><span class="mut">${esc(x.room)}</span></li>`).join('')}</ul>${nt?`<p class="hint">${plural(nt,'class').replace('classs','classes')} without a time won't appear on the timetable.</p>`:''}<p class="hint">This replaces your current schedule and marks these subjects Enrolled.</p>`}
  if(k=='st'){const{ids,miss}=matchCodes(v);go.disabled=!ids.size;o.innerHTML=(ids.size?`<p class="ok">Matches ${plural(ids.size,'subject')}: ${[...ids].map(i=>esc(lbl(i))).join(', ')}.</p>`:'<p class="bad">None of these are in your curriculum.</p>')+(miss.length?`<p class="hint">Not in your curriculum: ${miss.slice(0,12).map(esc).join(', ')}</p>`:'')}}
function doImp(k){const v=$('#ta').value;snap();let msg='';
  if(k=='cur'){const{rows,tt,meta}=parseCur(v);if(!rows.length)return;S.cur=rows;S.tt=tt;S.meta={...meta,prog:meta.prog||S.meta?.prog,cy:meta.cy||S.meta?.cy};prune();openY=null;msg=`Imported ${plural(rows.filter(c=>!c.el).length,'subject')}.`}
  if(k=='sch'){const r=parseSch(v);if(!r.length)return;S.sched=r;Object.keys(S.status).forEach(i=>{if(S.status[i]=='enr')delete S.status[i]});r.forEach(x=>{if(C(x.id)&&S.status[x.id]!='done')S.status[x.id]='enr'});msg=`Imported ${plural(r.length,'class').replace('classs','classes')}.`}
  if(k=='st'){const s=$('#ss').value,{ids}=matchCodes(v);if(!ids.size)return;ids.forEach(i=>s?S.status[i]=s:delete S.status[i]);msg=`Updated ${plural(ids.size,'subject')}.`}
  save();closeDlg();render();toast(msg,1)}
const bkText=()=>JSON.stringify({app:'falcon-planner',version:3,saved:new Date().toISOString(),data:S});
function backup(){opener=document.activeElement;bkData=null;
  $('#dc').innerHTML=`<header class="dh"><h2 id="dt">Back up and restore</h2><button class="ic" onclick="closeDlg()" aria-label="Close">${XI}</button></header>
  <p class="mut">Your curriculum, schedule, marks and plans are saved in this browser only. Clearing browser data deletes them, and they don't follow you to another device.</p>
  <section class="bks" aria-labelledby="bk1"><h3 id="bk1">Save a backup</h3><div class="row"><button class="btn" id="bsave" onclick="saveBk()" ${DLC||!IN_CLAUDE?'':'hidden'}>Save backup file</button><button class="btn alt" onclick="copyBk()">Copy backup text</button></div><label class="sr" for="bk">Backup text</label><textarea id="bk" readonly>${esc(bkText())}</textarea></section>
  <section class="bks" aria-labelledby="bk2"><h3 id="bk2">Restore</h3><p class="hint" style="margin:0">Choose a backup file or paste backup text. Restoring replaces everything here.</p><label class="sr" for="bf">Backup file</label><input type="file" id="bf" accept=".json,application/json,text/plain" onchange="readBk(this)"><label class="sr" for="br">Paste backup text</label><textarea id="br" placeholder="Paste backup text" oninput="pvBk()"></textarea><div id="bpv" aria-live="polite"></div><div class="row"><button class="btn" id="bgo" disabled onclick="restoreBk()">Restore backup</button></div></section>
  <section class="bks" aria-labelledby="bk3"><h3 id="bk3">Start over</h3><div class="row"><button class="btn alt" onclick="closeDlg();askSample()">Load the BSIT sample</button><button class="btn ghost" style="color:var(--bad)" onclick="closeDlg();askClear()">Delete everything</button></div></section>`;openDlg()}
async function saveBk(){if(!DLC){try{const u=URL.createObjectURL(new Blob([bkText()],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=`falcon-planner-backup-${new Date().toISOString().slice(0,10)}.json`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);toast('Backup downloaded.')}catch(e){toast("Couldn't download the file. Use Copy backup text instead.")}return}try{await DLC.save({filename:`falcon-planner-backup-${new Date().toISOString().slice(0,10)}.json`,data:bkText()});toast('Backup saved.')}catch(e){const c=e&&e.code;if(c=='declined')toast('Save cancelled.');else if(c=='rate_limited')toast('A save prompt is already open.');else{DLC=null;const b=$('#bsave');if(b)b.hidden=true;toast("Saving files isn't available here. Use Copy backup text instead.")}}}
function copyBk(){const t=bkText(),sel=()=>{const a=$('#bk');if(a){a.focus();a.select()}toast('Backup text is selected. Press Ctrl+C or Cmd+C to copy it.')};try{navigator.clipboard.writeText(t).then(()=>toast('Backup text copied. Paste it somewhere safe, like a note.'),sel)}catch(e){sel()}}
function readBk(inp){const f=inp.files&&inp.files[0],o=$('#bpv');if(!f)return;if(f.size>5e6){o.innerHTML='<p class="bad">That file is too large to be a Falcon Planner backup.</p>';return}const r=new FileReader();r.onload=()=>{$('#br').value=r.result;pvBk()};r.onerror=()=>{o.innerHTML="<p class=\"bad\">That file couldn't be read. Try pasting the backup text instead.</p>"};r.readAsText(f)}
function pvBk(){const v=$('#br').value.trim(),o=$('#bpv'),b=$('#bgo');bkData=null;b.disabled=true;if(!v){o.innerHTML='';return}let j;
  try{j=JSON.parse(v)}catch(e){o.innerHTML="<p class=\"bad\">This isn't complete backup text. Copy the whole backup and paste it again.</p>";return}
  if(!j||j.app!=='falcon-planner'||!j.data){o.innerHTML="<p class=\"bad\">This isn't a Falcon Planner backup.</p>";return}
  try{bkData=norm(JSON.parse(JSON.stringify(j.data)))}catch(e){o.innerHTML='<p class="bad">This backup is damaged and can\'t be restored.</p>';return}
  const d=j.saved?new Date(j.saved):null;o.innerHTML=`<p class="ok">Backup${d&&!isNaN(d)?' from '+d.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'}):''}: ${plural(bkData.cur.filter(c=>!c.el).length,'subject')}, ${plural(bkData.sched.length,'class').replace('classs','classes')}, ${plural(['A','B','C'].reduce((a,k)=>a+bkData.plans[k].length,0),'planned subject')}.</p>`;b.disabled=false}
function restoreBk(){if(!bkData)return;snap();const th=S.theme;S=bkData;if(!S.theme)S.theme=th;bkData=null;openY=null;save();closeDlg();render();toast('Backup restored.',1)}
function toast(m,u){const t=$('#toast');t.innerHTML=`<span>${esc(m)}</span>${u?'<button onclick="undo();this.closest(\'#toast\').classList.remove(\'on\')">Undo</button>':''}`;t.classList.toggle('act',!!u);t.classList.add('on');clearTimeout(toast.k);toast.k=setTimeout(()=>t.classList.remove('on'),u?8000:4000)}

/* ---------- shell ---------- */
const isDark=()=>S.theme?S.theme=='dark':matchMedia('(prefers-color-scheme: dark)').matches;
function applyTheme(){if(S.theme)document.documentElement.dataset.theme=S.theme;else delete document.documentElement.dataset.theme;const d=isDark(),b=$('#th');b.innerHTML=`${d?I_SUN:I_MOON}<span>${d?'Light mode':'Dark mode'}</span>`;b.setAttribute('aria-label',d?'Switch to light mode':'Switch to dark mode')}
function toggleTheme(){S.theme=isDark()?'light':'dark';save();applyTheme()}
function rail(){const{pc}=prog(),eu=S.sched.reduce((a,x)=>a+(+x.units||0),0);
  $('#nv').innerHTML=TABS.map(([k,l])=>`<a href="#${k}" id="nv-${k}" onclick="go('${k}');return false" ${tab==k?'aria-current="page"':''}>${NI[k]}<span>${l}</span></a>`).join('');
  $('#rs').innerHTML=`<div><p class="rk">${eu}</p><p class="rl">units this semester</p></div><div><p class="rk">${pc}<small>%</small></p><p class="rl">of your curriculum completed</p><div class="rb"><i style="width:${pc}%"></i></div></div>`}
function render(){const fid=document.activeElement&&document.activeElement.id;FM=new Map();BL=[];applyTheme();rail();
  $('#main').innerHTML=(tab=='schedule'?vSchedule():tab=='planner'?vPlanner():vCurriculum())+`<footer class="ft">Saved in this browser only. <button class="lnk" onclick="backup()">Back up your data</button></footer>`;$('#main').removeAttribute('aria-busy');
  if(tab=='planner')avail();if(tab=='schedule')placeNow();
  if(fid&&fid!=='main'){const e=document.getElementById(fid);if(e&&e!==document.activeElement)e.focus({preventScroll:true})}}
function hashTab(){const r=(location.hash||'').replace(/^#\/?/,'');return TABS.some(t=>t[0]==r)?r:'schedule'}
function go(k){if(k===tab)return;tab=k;try{history.pushState(null,'','#'+k)}catch(e){}render();scrollTo(0,0);$('#main').focus({preventScroll:true})}
function onNav(){closeDlg();const r=hashTab();if(r!==tab){tab=r;render();scrollTo(0,0)}}
addEventListener('popstate',onNav);addEventListener('hashchange',onNav);
$('#dlg').addEventListener('click',e=>{if(e.target===$('#dlg'))closeDlg()});
$('#dlg').addEventListener('close',()=>{if(opener&&opener.isConnected)opener.focus({preventScroll:true});opener=null});
setInterval(()=>{if(tab!=='schedule'||$('#dlg').open)return;const t=$('#today');if(t){const n=todayHTML();if(n)t.outerHTML=n}placeNow()},30000);
const IN_CLAUDE=!!(window.claude&&typeof window.claude.use=='function');
(async()=>{if(!IN_CLAUDE)return;try{DLC=await window.claude.use('downloads')}catch(e){DLC=null}const b=$('#bsave');if(b)b.hidden=!DLC})();
$('#bkb').innerHTML=`${I_BK}<span>Back up &amp; restore</span>`;
S=load();tab=hashTab();render();
