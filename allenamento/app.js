'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const fmt=n=>Number(n).toLocaleString('it-IT',{maximumFractionDigits:1});
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- piano ---------- */
// esercizio: [id, nome, serie, ripetizioni, passo kg]
const S={
 A:{n:'Forza A',d:'Gambe e petto',min:25,ex:[['squat','Squat al rack',4,6,5],['pull','Trazioni (kg = zavorra)',4,8,2.5],['bench','Panca piana',3,8,2.5],['rdl','Stacco rumeno',3,8,5],['cop','Copenhagen plank, secondi per lato',2,20,0]]},
 B:{n:'Forza B',d:'Parte alta, gambe a riposo',min:25,ex:[['press','Military press',4,8,2.5],['row','Rematore',4,10,2.5],['incl','Panca inclinata Smith',3,10,2.5],['face','Face pull ai cavi',3,15,2.5],['curl','Curl ai cavi',2,12,2.5],['push','Pushdown tricipiti',2,12,2.5]]},
 C:{n:'Forza C',d:'Gambe, per i mesi senza calcio',min:25,ex:[['dead','Stacco da terra',3,5,5],['bulg','Squat bulgaro, per gamba',3,8,2.5],['latp','Lat ai cavi',3,10,2.5],['calf','Calf in piedi',3,12,5]]},
 F:{n:'Allenamento calcio',d:'Cena con carboidrati e proteine',min:90,ex:[]},
 G:{n:'Partita',d:'Gambe fresche e tanta acqua',min:90,ex:[]},
 E:{n:'Bici o corsa',d:'Ritmo da conversazione',min:60,ex:[]}};
const GYM=['A','B','C'];
const MUS={squat:['quad','glut'],pull:['lat','bic'],bench:['chest','tri'],rdl:['ham','glut','low'],cop:['add','abs'],press:['sho','tri'],row:['lat','trap','bic'],incl:['chest','sho'],face:['sho','trap'],curl:['bic'],push:['tri'],dead:['ham','glut','low','trap'],bulg:['quad','glut','add'],latp:['lat','bic'],calf:['calf']};
const MN={quad:'Quadricipiti',ham:'Femorali',glut:'Glutei',add:'Adduttori',calf:'Polpacci',chest:'Petto',lat:'Dorsali',sho:'Spalle',trap:'Trapezi',bic:'Bicipiti',tri:'Tricipiti',abs:'Addome',low:'Lombari'};
const BASE={};for(const s of Object.values(S))for(const e of s.ex)BASE[e[0]]=e;
const BLOCKS=[['Gen e feb','Tecnica e base','3 ripetizioni di margine, movimenti puliti.'],['Mar e apr','Forza','Sali di carico, 2 ripetizioni di margine.'],['Mag e giu','Massa','Una serie in più su petto, schiena e spalle.'],['Lug e ago','Estate','Senza calcio: tre sedute di forza, con la C per le gambe.'],['Set e ott','Forza','Torna il calcio: due settimane con gambe ridotte.'],['Nov e dic','Massa e test','A dicembre confronta i massimali con gennaio.']];
const CHECKS=['150 g di proteine','2 litri di acqua','10 minuti di mobilità','A letto entro le 23','Niente alcol'];
const D=s=>new Date(s+'T12:00:00');
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const plus=(s,n)=>{const d=D(s);d.setDate(d.getDate()+n);return iso(d)};
const diff=(a,b)=>Math.round((D(b)-D(a))/864e5);
const wday=s=>(D(s).getDay()+6)%7;
const monday=s=>plus(s,-wday(s));
const START='2027-01-11',END='2027-12-31';
const today=()=>iso(new Date());
const summer=s=>{const m=D(s).getMonth();return m===6||m===7};
function planned(s){if(s<START||s>END)return null;return (summer(s)?['A',null,'B',null,'C',null,'E']:['A',null,'F','B','G',null,'E'])[wday(s)]}
const deload=s=>s>=START&&Math.floor(diff(START,monday(s))/7)%5===4;
function sets(e,s){let n=e[2];const b=Math.floor(D(s).getMonth()/2);
 if((b===2||b===5)&&['bench','row','press','incl'].includes(e[0]))n++;
 if(s>='2027-09-01'&&s<='2027-09-14'&&['squat','rdl'].includes(e[0]))n=Math.min(n,2);
 return deload(s)?Math.ceil(n/2):n}
const say=(s,o)=>D(s).toLocaleDateString('it-IT',o||{weekday:'long',day:'numeric',month:'long'});

/* ---------- dati ---------- */
let data={},col=null,cloud=false,draft={};
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}};
const okDate=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d$/.test(x);
const num=x=>Number.isFinite(+x)?Math.max(0,+x):0;
// tutto ciò che entra (backup, database) viene ripulito qui
function clean(v){if(!v||!okDate(v.date))return null;const o={kind:v.kind,date:v.date};
 if(v.kind==='s'){if(!S[v.type])return null;o.type=v.type;o.min=num(v.min)||S[v.type].min;o.lifts={};for(const k in v.lifts||{})if(BASE[k])o.lifts[k]={kg:num(v.lifts[k].kg),reps:num(v.lifts[k].reps),sets:num(v.lifts[k].sets)||BASE[k][2]}}
 else if(v.kind==='w')o.kg=num(v.kg);
 else if(v.kind==='r')for(const k of['sleep','legs','energy'])o[k]=Math.min(5,num(v[k]));
 else if(v.kind==='c')o.on=(Array.isArray(v.on)?v.on:[]).map(Number).filter(n=>CHECKS[n]);
 else return null;return o}
function cleanAll(x){const o={};for(const k in x||{})if(/^\w[\w-]{0,60}$/.test(k)){const v=clean(x[k]);if(v)o[k]=v}return o}
let tt;function toast(m){$('toast').textContent=m;$('toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('toast').classList.remove('on'),2600)}
const queue={};
async function save(id,v,msg){
 const old=data[id];if(v)data[id]=v;else delete data[id];
 if(cloud){const prev=queue[id]||Promise.resolve();const job=queue[id]=prev.catch(()=>{}).then(()=>v?col.doc(id).set(v):col.doc(id).delete());
  try{await job;if(msg)toast(msg)}catch{if(old)data[id]=old;else delete data[id];toast('Non salvato. Controlla la connessione e riprova.');render();return false}}
 else if(!store.set('aos',data)){if(old)data[id]=old;else delete data[id];toast('Memoria piena: non salvato.');return false}
 else if(msg)toast(msg);
 return true}
const all=k=>Object.values(data).filter(v=>v.kind===k).sort((a,b)=>a.date<b.date?-1:1);
const at=(s,t)=>data['s_'+s+'_'+t];
const vol=l=>Object.entries(l.lifts).reduce((a,[k,x])=>a+(k==='cop'?0:x.kg*x.reps*x.sets),0);
const score=r=>r&&r.sleep&&r.legs&&r.energy?Math.round((r.sleep+r.legs+r.energy)/15*100):0;
const e1=x=>x.kg*(1+x.reps/30);

/* ---------- pezzi ---------- */
const card=(t,pill,body,cls='')=>`<section class="p ${cls}"><div class="t"><h2>${t}</h2>${pill?`<span class="pill">${pill}</span>`:''}</div>${body}</section>`;
const head=(a,b,s)=>`<header><h1>${a} <em>${b}</em></h1><p class="sub">${s}</p></header>`;
const bars=(v,c,l,r)=>{const m=Math.max(...v,1);return `<div class="bars" style="--c:${c}">${v.map((x,i)=>`<i class="${x?'':'z'}" style="--i:${i};height:${x?Math.max(6,x/m*100):4}%"></i>`).join('')}</div><div class="axis"><span>${l}</span><span>${r}</span></div>`};
function ring(v){const c=2*Math.PI*50;return `<svg viewBox="0 0 118 118" role="img" aria-label="Prontezza ${v||'non inserita'}"><circle cx="59" cy="59" r="50" fill="none" stroke="#fff2" stroke-width="9"/>${v?`<circle cx="59" cy="59" r="50" fill="none" stroke="${v>=65?'#b9f22e':v>=45?'#ffb733':'#ff3b74'}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${c*v/100} ${c}" transform="rotate(-90 59 59)"/>`:''}<text x="59" y="66" text-anchor="middle" style="font-size:34px;fill:#fff;letter-spacing:-1px">${v||'–'}</text><text x="59" y="83" text-anchor="middle">su 100</text></svg>`}
function lines(series){const pts=series.flatMap(s=>s.p);if(!pts.length)return '<p class="m">Il grafico nasce con la prima seduta registrata.</p>';
 const t0=Math.min(...pts.map(p=>+D(p[0]))),t1=Math.max(...pts.map(p=>+D(p[0]))),y=pts.map(p=>p[1]);let lo=Math.min(...y),hi=Math.max(...y);if(hi-lo<4){lo-=2;hi+=2}
 const X=d=>40+284*(t1===t0?1:(D(d)-t0)/(t1-t0)),Y=v=>112-96*(v-lo)/(hi-lo);
 return `<svg viewBox="0 0 340 138">${[lo,(lo+hi)/2,hi].map(v=>`<path d="M40 ${Y(v)}H330" stroke="#fff2"/><text x="32" y="${Y(v)+4}" text-anchor="end">${Math.round(v)}</text>`).join('')}${series.map(s=>s.p.length?`<polyline points="${s.p.map(p=>X(p[0])+','+Y(p[1])).join(' ')}" fill="none" stroke="${s.c}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="${X(s.p.at(-1)[0])}" cy="${Y(s.p.at(-1)[1])}" r="4" fill="${s.c}"/>`:'').join('')}<text x="40" y="134">${say(iso(new Date(t0)),{day:'numeric',month:'short'})}</text>${t1>t0?`<text x="330" y="134" text-anchor="end">${say(iso(new Date(t1)),{day:'numeric',month:'short'})}</text>`:''}</svg>`}

/* ---------- corpo ---------- */
const SIL='M100 50L109 53C109 64 112 69 122 73C136 77 146 80 150 94C153 106 152 118 155 132C159 150 165 168 169 190C171 200 174 212 171 220C167 224 162 220 160 212C156 194 148 176 143 160C139 148 137 136 135 122C134 140 131 152 130 166C130 182 139 196 141 216C143 246 139 268 134 290C138 312 136 334 129 362C126 378 127 390 131 400C133 408 127 412 116 410C111 406 113 396 113 386C112 366 108 344 110 318C110 296 106 262 101 228L100 228Z';
const DEL='M127 76C140 76 149 84 150 98C149 106 145 110 140 106C139 96 136 86 127 80Z',ARM='M139 112C145 108 150 112 152 122C154 134 155 143 152 149C147 149 142 139 140 130Z';
const BODY={Fronte:[['chest','M102 86C112 80 126 80 134 88C137 100 132 112 120 115C110 117 103 113 102 108Z'],['sho',DEL],['bic',ARM],
 ['abs','M102 120H113Q116 120 116 123V131Q116 134 113 134H102ZM102 137H113Q116 137 116 140V148Q116 151 113 151H102ZM102 154H113Q116 154 116 157V165Q116 168 113 168H102ZM102 171H115C114 186 108 197 102 203Z'],['abs','M119 120C126 118 131 116 132 120C131 140 128 152 127 168C124 176 121 180 118 182C119 160 119 140 119 120Z'],
 ['quad','M117 201C129 196 137 206 139 222C140 246 137 266 131 284C127 262 121 230 117 201Z'],['quad','M114 206C119 232 124 260 128 285C121 287 117 281 116 270C112 246 111 224 114 206Z'],['add','M103 216C107 210 110 212 110 222C111 240 112 256 113 270C107 258 103 236 103 216Z'],['calf','M115 300C121 294 129 296 133 304C135 322 132 342 127 358C120 350 115 326 115 300Z']],
Retro:[['trap','M101 58C106 70 114 76 124 79C116 90 108 104 101 122Z'],['sho',DEL],['tri',ARM],['lat','M103 126C110 106 120 92 135 92C138 108 134 128 130 146C120 150 110 149 103 155Z'],['low','M102 160C110 153 119 153 129 150C128 164 129 172 131 180C120 181 110 183 102 189Z'],
 ['glut','M102 194C112 185 128 183 137 194C141 210 139 222 129 228C116 232 104 228 102 220Z'],['ham','M106 234C112 236 118 236 122 235C122 254 121 272 119 286C115 286 114 288 113 290C110 270 106 250 106 234Z'],['ham','M125 234C131 233 136 231 140 228C141 250 137 272 131 288C128 285 125 285 122 286C124 270 125 252 125 234Z'],
 ['calf','M113 298C116 293 119 292 122 293C123 312 123 332 122 348C117 340 113 322 113 298Z'],['calf','M125 293C129 294 132 297 134 302C138 320 133 340 127 354C125 338 125 314 125 293Z']]};
const heat=q=>!q?'#ffffff24':q<12?'#ffc233':q<24?'#ff8143':'#ff3467';
function bodies(m){return '<div class="bodies">'+Object.entries(BODY).map(([n,ps])=>{const half=`<path d="${SIL}" fill="#b9aba3" fill-opacity=".38"/>`+ps.map(([k,d])=>`<path d="${d}" fill="${heat(m[k])}" stroke="#00000030"/>`).join('');
 return `<div><svg viewBox="26 6 148 410" role="img" aria-label="${n}"><ellipse cx="100" cy="32" rx="16" ry="21" fill="#b9aba3" fill-opacity=".5"/><g>${half}</g><g transform="translate(200 0) scale(-1 1)">${half}</g></svg><p class="m">${n}</p></div>`}).join('')+'</div>'}
function load(days){const t=today(),from=plus(t,1-days),m={};for(const l of all('s'))if(l.date>=from&&l.date<=t){for(const k in l.lifts)for(const x of MUS[k])m[x]=(m[x]||0)+l.lifts[k].sets;if(!GYM.includes(l.type))for(const x of['quad','ham','add','calf'])m[x]=(m[x]||0)+2}return m}

/* ---------- schermate ---------- */
let sel=null,selDate=null;
const V={
oggi(){const t=today(),p=planned(t),left=diff(t,START),r=data['r_'+t]||{},sc=score(r),mon=monday(t);
 const week=[0,1,2,3,4,5,6].map(i=>{const d=plus(mon,i);return{d,p:planned(d),l:all('s').filter(l=>l.date===d)}}),need=week.filter(x=>x.p&&x.p!=='E').length,got=week.filter(x=>x.p&&x.p!=='E'&&at(x.d,x.p)).length;
 const doneP=p&&at(t,p);let n=t<START?START:t,guard=0;while((!planned(n)||at(n,planned(n)))&&n<=END&&guard++<400)n=plus(n,1);const nx=planned(n),chk=(data['c_'+t]||{}).on||[];
 const h=left>0?[`${left===1?'Manca un giorno':'Mancano '+left+' giorni'}.`,'Si parte lunedì 11.']:t>END?['2027 chiuso.','Guarda la scia nella schermata Anno.']:!p?['Oggi si recupera.','È qui che cresci.']:doneP?['Seduta fatta.','Bel lavoro.']:['Oggi '+S[p].n+'.',S[p].d+'.'];
 const wk=[...Array(12)].map((_,i)=>{const a=plus(mon,(i-11)*7),b=plus(a,6);return all('s').filter(l=>l.date>=a&&l.date<=b).reduce((s,l)=>s+l.min,0)});
 const rate=(k,l)=>`<div class="rate"><span class="m">${l}</span><div>${[1,2,3,4,5].map(v=>`<button data-rate="${k}" data-v="${v}" aria-pressed="${r[k]===v}" aria-label="${l} ${v} su 5">${v}</button>`).join('')}</div></div>`;
 return head(...h,say(t)+(deload(t)?' · settimana di scarico':''))
 +card('Prontezza',sc?(sc>=65?'Spingi':sc>=45?'Normale':'Vai piano'):'Come stai?',`<div class="ready">${ring(sc)}<div style="display:grid;gap:7px">${rate('sleep','Sonno')}${rate('legs','Gambe')}${rate('energy','Energia')}</div></div>${bars([...Array(14)].map((_,i)=>score(data['r_'+plus(t,i-13)])),'var(--lime)','14 giorni fa','oggi')}${sc&&sc<45?'<p class="m">Giornata scarica: fai metà delle serie.</p>':''}`)
 +(nx?card('Prossima seduta',n===t?'Oggi':say(n,{weekday:'short',day:'numeric',month:'short'}),`<div class="n">${S[nx].min}<small>min · ${S[nx].n}</small></div>${S[nx].ex.map(e=>`<div class="li"><span>${e[1]}</span><span class="m">${sets(e,n)} × ${e[3]}</span></div>`).join('')||`<p class="m">${S[nx].d}</p>`}<button class="go" data-open="${nx}" data-date="${n}">Apri la seduta</button>`):'')
 +card('Questa settimana',`${got} di ${need||0} sedute`,`<div class="n">${wk[11]}<small>minuti</small></div>${bars(wk,'var(--mint)','12 settimane fa','ora')}`)
 +card('Ogni giorno',`${chk.length} di ${CHECKS.length}`,CHECKS.map((c,i)=>`<label class="chk"><input type="checkbox" id="chk${i}" data-chk="${i}" ${chk.includes(i)?'checked':''}>${c}</label>`).join(''))},

allena(){const t=today();if(!sel){selDate=t;sel=planned(t)||'A'}const s=S[sel],id='s_'+selDate+'_'+sel,old=data[id],dk=draft[id]||{};
 const ex=s.ex.map(e=>{const [k,name,,top,step]=e,n=sets(e,selDate),p=all('s').filter(l=>l.date<selDate&&l.lifts[k]).at(-1)?.lifts[k],o=old?.lifts[k];
  const tip=p?(k==='cop'?` · ultima ${fmt(p.reps)} s`:` · ultima ${fmt(p.kg)} kg × ${fmt(p.reps)}`)+(step&&p.reps>=top&&!deload(selDate)?` · <span class="done">prova ${fmt(p.kg+step)} kg</span>`:''):'';
  const f=(x,l,v)=>`<input id="${k}_${x}" data-f="${k}_${x}" type="number" inputmode="decimal" min="0" step="any" placeholder="${l}" aria-label="${name}, ${l}" value="${esc(dk[k+'_'+x]??v??'')}">`,done=dk[k+'_n']??(o?o.sets:0);
  return `<div class="ex"><div${k==='cop'?' style="grid-column:1/3"':''}><h2>${name}</h2><p class="m">${n} × ${top}${tip}</p></div>${k==='cop'?'':f('kg','kg',o?.kg)}${f('reps',k==='cop'?'sec':'rip.',o?.reps)}<div class="sets">${[...Array(n)].map((_,i)=>`<button data-set="${k}" data-v="${i+1}" aria-pressed="${i<done}">Serie ${i+1}</button>`).join('')}</div></div>`}).join('');
 return head(s.n+'.',s.d+'.',(deload(selDate)?'Settimana di scarico: metà serie, stessi carichi. ':'')+(s.ex.length?'5 minuti di riscaldamento, poi gli esercizi a coppie: una serie di uno, una dell’altro.':'Segna quanto è durata.'))
 +`<section class="p wide"><div class="row"><select id="pick" aria-label="Seduta">${Object.keys(S).map(k=>`<option value="${k}" ${k===sel?'selected':''}>${S[k].n}</option>`).join('')}</select><input id="when" type="date" value="${selDate}" aria-label="Data"></div>${ex?'<p class="m">Tocca una serie quando la finisci: parte il recupero. Scrivi kg (bilanciere compreso) e le ripetizioni della serie peggiore.</p>':''}${ex}
 <label class="li" style="align-items:center"><span>Minuti</span><input id="min" data-f="min" style="width:90px" type="number" inputmode="numeric" min="1" value="${esc(dk.min??old?.min??s.min)}"></label>
 <button class="go" data-save>${old?'Aggiorna la seduta':'Salva la seduta'}</button>${old?'<button data-del>Cancella questa seduta</button>':''}</section>`},

corpo(){const m=load(28),top=Object.entries(m).sort((a,b)=>b[1]-a[1]),L=all('s'),mon=monday(today()),vw=[...Array(8)].map((_,i)=>{const a=plus(mon,(i-7)*7),b=plus(a,6);return L.filter(l=>l.date>=a&&l.date<=b).reduce((s,l)=>s+vol(l),0)});
 const ser=[['squat','Squat','#fff'],['bench','Panca','#a3aaff'],['press','Military press','#4fe6ae']].map(([k,n,c])=>({n,c,p:L.filter(l=>l.lifts[k]?.kg&&l.lifts[k].reps).map(l=>[l.date,e1(l.lifts[k])])})),sq=ser[0].p.at(-1),mx=top[0]?.[1]||1;
 return (top.length?head(MN[top[0][0]]+' in testa.',top[0][1]+' serie in 28 giorni.','Il calcio, la bici e la corsa contano 2 serie sulle gambe'):head('Mappa ancora spenta.','Si accende con la prima seduta.','Ogni serie colora i muscoli che hai usato'))
 +card('Mappa muscolare','28 giorni',bodies(m)+`<div class="leg"><span><i style="--c:#ffc233"></i>1–11 serie</span><span><i style="--c:#ff8143"></i>12–23</span><span><i style="--c:#ff3467"></i>24 o più</span><span><i style="--c:#fff4"></i>A riposo</span></div>`)
 +`<div style="display:grid;gap:12px;grid-template-columns:minmax(0,1fr)">`+card('Massimali stimati','1 ripetizione',(sq?`<div class="n">${fmt(sq[1])}<small>kg di squat</small></div>`:'')+lines(ser)+`<div class="leg">${ser.map(s=>`<span><i style="--c:${s.c}"></i>${s.n}</span>`).join('')}</div>`)
 +card('Carico sollevato','8 settimane',`<div class="n">${fmt(Math.round(vw[7]))}<small>kg questa settimana</small></div>${bars(vw,'var(--violet)','8 settimane fa','ora')}`)+'</div>'
 +(top.length?card('Serie per muscolo',`${top.length} di 13 allenati`,top.map(([k,n])=>`<div class="mus"><span>${MN[k]}</span><u style="--w:${n/mx*100}%"></u><span>${n}</span></div>`).join(''),'dark wide'):'')},

piano(){const t=today(),base=t<START?START:monday(t),cur=Math.floor(D(base).getMonth()/2),b=BLOCKS[cur];
 return head(b[1]+'.',b[2],(t<START?'Prima settimana: ':'Settimana ')+say(base,{day:'numeric',month:'long'})+' – '+say(plus(base,6),{day:'numeric',month:'long'})+(deload(base)?' · scarico':''))
 +card('La settimana',deload(base)?'Scarico':'Normale',['Lun','Mar','Mer','Gio','Ven','Sab','Dom'].map((g,i)=>{const d=plus(base,i),p=planned(d),ok=p&&at(d,p);return p?`<button class="day ${d===t?'on':''}" data-open="${p}" data-date="${d}"><b>${g}</b><span>${S[p].n}<br><span class="m">${S[p].d}</span></span><span class="${ok?'done':p==='E'?'m':'hard'}">${ok?'✓ fatta':p==='E'?'facoltativa':S[p].min+' min'}</span></button>`:`<div class="day ${d===t?'on':''}"><b>${g}</b><span class="m">Recupero</span><span></span></div>`}).join(''))
 +card('I sei blocchi','2027',BLOCKS.map((x,i)=>`<div class="li"><span><b style="font-weight:600${i===cur?';color:var(--peri)':''}">${x[0]} · ${x[1]}</b><br><span class="m">${x[2]}</span></span></div>`).join(''))
 +card('Regole per crescere','',['Chiudi tutte le ripetizioni? La volta dopo sali di carico: lo suggerisce l’app.','Circa 250 kcal sopra il mantenimento, massimo 0,2 kg in più a settimana.','7–9 ore di sonno, soprattutto dopo la partita.','Ogni quinta settimana è di scarico: le serie si dimezzano da sole.','Se un dolore cambia il modo di muoverti, fermati e fallo vedere.'].map(x=>`<p>${x}</p>`).join(''),'wide')},

anno(){const L=all('s').filter(l=>l.date.startsWith('2027')),h=L.reduce((s,l)=>s+l.min,0)/60,days=new Set(L.map(l=>l.date)),w=all('w');
 let cells='';for(let i=0;i<wday('2027-01-01');i++)cells+='<i style="visibility:hidden"></i>';for(let i=0;i<365;i++){const d=plus('2027-01-01',i),m=L.filter(l=>l.date===d).reduce((s,l)=>s+l.min,0);cells+=`<i title="${d}${m?': '+m+' min':''}" ${m?`style="background:rgba(79,230,174,${m<=30?.55:m<=60?.78:1})"`:planned(d)?'style="background:#4fe6ae30"':''}></i>`}
 const app=!cloud&&!inClaude,standalone=matchMedia('(display-mode:standalone)').matches||navigator.standalone;
 return head(L.length?`${fmt(h)} ore in ${L.length} ${L.length===1?'seduta':'sedute'}.`:'Il 2027 è da accendere.',L.length?`${days.size} giorni attivi.`:'Ogni seduta è una luce.','Da sinistra a destra, gennaio – dicembre')
 +card('La scia dell’anno',`${L.length} sedute`,`<canvas id="stream" role="img" aria-label="${L.length} sedute del 2027 come punti luminosi"></canvas><div class="axis"><span>Gen</span><span>Apr</span><span>Lug</span><span>Ott</span><span>Dic</span></div><p class="m" id="tip">Luci accese: sedute fatte, più grandi se più lunghe. Luci fioche: quelle in programma. Toccane una.</p>`,'dark wide')
 +card('Giorno per giorno',`${days.size} giorni attivi`,`<div class="heat">${cells}</div><p class="m">Più è acceso, più minuti hai fatto. In ombra i giorni in programma.</p>`,'dark wide')
 +card('Peso corporeo',w.length?say(w.at(-1).date,{day:'numeric',month:'short'}):'',(w.length?`<div class="n">${fmt(w.at(-1).kg)}<small>kg</small></div>`:'')+(w.length?lines([{c:'#ff8143',p:w.map(x=>[x.date,x.kg])}]):'<p class="m">Pesati al mattino, una volta a settimana.</p>')+`<div class="row"><input id="bw" type="number" inputmode="decimal" step="0.1" placeholder="Peso di oggi, kg" aria-label="Peso di oggi in kg"><button class="go" data-bw>Salva il peso</button></div>`)
 +(app?card('App e dati',standalone?'Installata':'Nel browser',(standalone?'':`${install?'<button class="go" data-inst>Installa l’app</button>':'<p>Su iPhone apri questa pagina in Safari, tocca Condividi, poi «Aggiungi alla schermata Home».</p>'}`)+'<p class="m">I dati stanno solo su questo telefono. Salva un backup ogni tanto: se cancelli l’app, si perdono.</p><div class="row"><button data-exp>Salva un backup</button><button data-imp>Ripristina</button></div><input id="file" type="file" accept=".json,application/json" hidden>'):card('Dati','Privati','<p class="m">In questa versione i dati sono legati al tuo account Claude e serve la connessione.</p>'))}
};

/* ---------- scia luminosa ---------- */
let raf=0;
const rnd=n=>{const x=Math.sin(n*127.1+11.7)*43758.5453;return x-Math.floor(x)};
function glow(rgb){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,`rgba(${rgb},1)`);r.addColorStop(.13,`rgba(${rgb},.8)`);r.addColorStop(.38,`rgba(${rgb},.2)`);r.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=r;g.fillRect(0,0,64,64);return c}
function stream(){cancelAnimationFrame(raf);const c=$('stream');if(!c)return;const k=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;c.width=w*k;c.height=h*k;const g=c.getContext('2d'),mint=glow('60,232,172'),white=glow('190,245,225');
 const band=x=>.5+.1*Math.sin(x*9)+.05*Math.sin(x*23),pts=[];
 for(let i=0;i<365;i++){const d=plus('2027-01-01',i),done=all('s').filter(l=>l.date===d),p=planned(d),x=i/364;
  done.forEach((l,j)=>pts.push({x,y:band(x)+(rnd(i+j*400)-.5)*.42,r:7+l.min/11,a:.8,s:l.type==='G'?white:mint,i,t:`${say(d)}: ${S[l.type].n}, ${l.min} min`+(vol(l)?`, ${fmt(Math.round(vol(l)))} kg`:'')}));
  if(p&&!at(d,p)&&d>=today())pts.push({x,y:band(x)+(rnd(i)-.5)*.42,r:5+S[p].min/13,a:.34,s:mint,i,t:`${say(d)}: ${S[p].n}, in programma`})}
 const dust=[...Array(420)].map((_,i)=>{const x=rnd(i+900);return{x,y:band(x)+(rnd(i+1900)+rnd(i+2900)-1)*.34,r:.4+rnd(i+3900)*.9,a:.12+rnd(i+4900)*.3}});
 const PX=x=>14+x*(w-28),t0=performance.now();
 const draw=now=>{const t=(now-t0)/1000,rev=calm?2:t/1.6;g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,w,h);g.globalCompositeOperation='lighter';g.fillStyle='#7ff0cb';
  for(const q of dust){g.globalAlpha=q.a;g.beginPath();g.arc(PX(q.x),q.y*h,q.r,0,7);g.fill()}
  for(const q of pts){const v=Math.max(0,Math.min(1,(rev-q.x)*5));if(!v)continue;const r=q.r*(calm?1:1+.09*Math.sin(t*1.5+q.i)),y=q.y*h+(calm?0:2*Math.sin(t*.8+q.i*1.7));g.globalAlpha=q.a*v;g.drawImage(q.s,PX(q.x)-r,y-r,r*2,r*2)}
  if(!calm&&document.visibilityState==='visible')raf=requestAnimationFrame(draw)};
 raf=requestAnimationFrame(draw);
 c.onclick=e=>{const b=c.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;let best,bd=900;for(const q of pts){const d=(PX(q.x)-x)**2+(q.y*h-y)**2-(q.a>.5?150:0);if(d<bd){bd=d;best=q}}if(best)$('tip').textContent=best.t}}

/* ---------- sfondo: tramonto sul lago, disegnato ---------- */
let bgw=0;
function sky(){const c=$('bg'),w=innerWidth,h=Math.max(innerHeight,c.clientHeight);if(Math.abs(w-bgw)<2)return;bgw=w;c.width=w;c.height=h;const g=c.getContext('2d'),hz=h*.47;
 let l=g.createLinearGradient(0,0,0,hz);[[0,'#55545f'],[.3,'#80685f'],[.62,'#b97c50'],[.86,'#e99a4e'],[1,'#ffc477']].forEach(s=>l.addColorStop(...s));g.fillStyle=l;g.fillRect(0,0,w,hz+1);
 const sx=w*.3,sun=g.createRadialGradient(sx,hz-h*.05,0,sx,hz-h*.05,h*.36);sun.addColorStop(0,'rgba(255,236,190,.95)');sun.addColorStop(.12,'rgba(255,205,130,.62)');sun.addColorStop(1,'rgba(255,150,70,0)');g.fillStyle=sun;g.fillRect(0,0,w,hz);
 for(let i=0;i<70;i++){const y=rnd(i)*hz*.85,x=rnd(i+50)*w,rw=w*(.2+rnd(i+99)*.55),rh=5+rnd(i+150)*h*.03;g.save();g.translate(x,y);g.scale(rw/50,rh/50);const q=g.createRadialGradient(0,0,0,0,0,50),col=i%3?'52,44,54':'255,182,118';q.addColorStop(0,`rgba(${col},${i%3?.3:.24})`);q.addColorStop(1,`rgba(${col},0)`);g.fillStyle=q;g.fillRect(-50,-50,100,100);g.restore()}
 l=g.createLinearGradient(0,hz,0,h);[[0,'#d2803f'],[.14,'#87492f'],[.42,'#2b1a20'],[1,'#07080e']].forEach(s=>l.addColorStop(...s));g.fillStyle=l;g.fillRect(0,hz,w,h-hz);
 for(let i=0;i<190;i++){const v=rnd(i+300)**1.7,y=hz+v*h*.34,rw=(8+rnd(i+700)*60)*(1+v*2);g.globalAlpha=.34*(1-v);g.fillStyle='#ffd394';g.fillRect(sx+(rnd(i+500)-.5)*w*(.16+v*.7)-rw/2,y,rw,1+v*1.5)}g.globalAlpha=1;
 const ridge=(seed,base,amp,colr)=>{g.fillStyle=colr;g.beginPath();g.moveTo(0,base);for(let x=0;x<=w;x+=3){const u=x/Math.max(w,500)*3+seed,e=.35+.65*Math.abs(x/w-.3)*1.5;g.lineTo(x,base-amp*e*(.55+.25*Math.sin(u*2.3)+.13*Math.sin(u*6.1)+.06*Math.sin(u*17)+.03*Math.sin(u*41)))}g.lineTo(w,base);g.fill()};
 ridge(1.2,hz+1,h*.13,'rgba(116,68,54,.8)');ridge(4.4,hz+2,h*.075,'#40252a');
 g.fillStyle='#05060a';g.beginPath();g.moveTo(0,h);for(let x=0;x<=w;x+=5)g.lineTo(x,h*.89-h*.035*(Math.sin(x*.011+2)+.5*Math.sin(x*.037)+.3*Math.sin(x*.12)));g.lineTo(w,h);g.fill()}

/* ---------- timer di recupero ---------- */
let tend=0,tint=0,ac=null,lock=null;
function rest(s){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume()}catch{}
 navigator.wakeLock?.request('screen').then(x=>{lock?.release();lock=x}).catch(()=>{});
 tend=Date.now()+s*1000;$('timer').hidden=false;clearInterval(tint);const tick=()=>{const l=Math.ceil((tend-Date.now())/1000);$('tleft').textContent=Math.max(0,l);if(l<=0){stopRest();navigator.vibrate?.([200,100,200]);try{[0,.25].forEach(o=>{const n=ac.createOscillator(),v=ac.createGain();n.frequency.value=880;v.gain.value=.16;n.connect(v).connect(ac.destination);n.start(ac.currentTime+o);n.stop(ac.currentTime+o+.15)})}catch{}toast('Recupero finito: prossima serie.')}};tick();tint=setInterval(tick,250)}
function stopRest(){clearInterval(tint);$('timer').hidden=true;lock?.release().catch(()=>{});lock=null}
$('tstop').onclick=stopRest;

/* ---------- navigazione ed eventi ---------- */
const TABS=[['oggi','Oggi','<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>'],['allena','Allena','<path d="M7 6v12M4 9v6M17 6v12M20 9v6M7 12h10"/>'],['corpo','Corpo','<circle cx="12" cy="5" r="2.3"/><path d="M6 10h12M12 10v5M12 15l-3 6M12 15l3 6"/>'],['piano','Piano','<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8 3v4M16 3v4"/>'],['anno','Anno','<path d="M3 17c4 0 4-9 8-9s4 5 10-2"/><circle cx="20" cy="6" r="1.2"/>']];
$('dock').innerHTML=TABS.map(([k,n,i])=>`<button data-tab="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${i}</svg>${n}</button>`).join('');
const fromHash=()=>V[location.hash.slice(1)]?location.hash.slice(1):'oggi';
let tab=fromHash(),install=null,lastDay=today();
const inClaude=!!window.claude||!/(^|\.)github\.io$|^localhost$|^127\./.test(location.hostname);
function render(){cancelAnimationFrame(raf);const hs=document.querySelector('.heat')?.scrollLeft;$('view').innerHTML=V[tab]();document.querySelectorAll('[data-tab]').forEach(b=>b.dataset.tab===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));if(tab==='anno'){stream();const q=document.querySelector('.heat');q.scrollLeft=hs??Math.max(0,diff('2027-01-01',today())/7*14-200)}}
function go(t){tab=t;try{history.replaceState(null,'','#'+t)}catch{}render();scrollTo(0,0)}
addEventListener('hashchange',()=>{tab=fromHash();render()});
const sid=()=>'s_'+selDate+'_'+sel;
function note(k,v){(draft[sid()]=draft[sid()]||{})[k]=v;store.set('aosd',draft)}
document.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset,t=today();
 if(d.tab){if(d.tab==='allena'&&tab!=='allena'&&!Object.keys(draft).length)sel=null;go(d.tab)}
 else if(d.open){sel=d.open;selDate=d.date;go('allena')}
 else if(d.rate){const id='r_'+t,r={kind:'r',date:t,...data[id]};r[d.rate]=+d.v;const s=save(id,r);render();await s}
 else if(d.set){const n=b.getAttribute('aria-pressed')==='true'&&b.nextElementSibling?.getAttribute('aria-pressed')!=='true'?+d.v-1:+d.v;note(d.set+'_n',n);b.parentElement.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.v<=n));if(n===+d.v)rest(60)}
 else if('save'in d){const id=sid(),lifts={},dk=draft[id]||{};let miss='';for(const e of S[sel].ex){const k=e[0],r=$(k+'_reps').value,kg=$(k+'_kg')?.value||'',n=dk[k+'_n']??data[id]?.lifts[k]?.sets;if(r!=='')lifts[k]={kg:num(kg),reps:num(r),sets:n||sets(e,selDate)};else if(kg!==''||dk[k+'_n'])miss=miss||e[1]}
  if(miss)return toast('Mancano le ripetizioni: '+miss+'.');if(S[sel].ex.length&&!Object.keys(lifts).length)return toast('Scrivi almeno un esercizio.');
  if(await save(id,{kind:'s',date:selDate,type:sel,min:num($('min').value)||S[sel].min,lifts},'Seduta salvata.')){delete draft[id];store.set('aosd',draft);stopRest();go('corpo')}}
 else if('del'in d){if(!d.sure){d.sure=1;b.textContent='Tocca ancora per cancellare';return}const id=sid();if(await save(id,null,'Seduta cancellata.')){delete draft[id];store.set('aosd',draft);render()}}
 else if('bw'in d){const x=+$('bw').value;if(x<30||x>250)return toast('Scrivi il peso in kg, per esempio 81,5.');if(await save('w_'+t,{kind:'w',date:t,kg:x},'Peso salvato.'))render()}
 else if('inst'in d){install.prompt();await install.userChoice;install=null;render()}
 else if('exp'in d){const f=new File([JSON.stringify({app:'athlete-os',v:1,data})],'athlete-os-'+t+'.json',{type:'application/json'});try{if(navigator.canShare?.({files:[f]}))await navigator.share({files:[f]});else{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}}catch(x){if(x.name!=='AbortError')toast('Backup non riuscito. Riprova.')}}
 else if('imp'in d)$('file').click()});
document.addEventListener('change',async e=>{const x=e.target,t=today();
 if(x.id==='pick'){sel=x.value;render()}else if(x.id==='when'){selDate=okDate(x.value)?x.value:t;render()}
 else if(x.dataset.chk){const on=new Set((data['c_'+t]||{}).on||[]);x.checked?on.add(+x.dataset.chk):on.delete(+x.dataset.chk);x.closest('.p').querySelector('.pill').textContent=on.size+' di '+CHECKS.length;save('c_'+t,{kind:'c',date:t,on:[...on]})}
 else if(x.id==='file'&&x.files[0]){try{const j=JSON.parse(await x.files[0].text());if(j.app!=='athlete-os')throw 0;const n=cleanAll(j.data),m={...data,...n};if(!store.set('aos',m))throw 0;data=m;render();toast(Object.keys(n).length+' voci ripristinate.')}catch{toast('Questo file non è un backup di Athlete OS.')}x.value=''}});
document.addEventListener('input',e=>{if(e.target.dataset.f)note(e.target.dataset.f,e.target.value)});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();install=e;if(tab==='anno')render()});
addEventListener('resize',()=>{const o=bgw;sky();if(o!==bgw&&tab==='anno')stream()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;if(today()!==lastDay){lastDay=today();if(tab!=='allena')render()}else if(tab==='anno')stream()});

data=cleanAll(store.get('aos'));draft=store.get('aosd')||{};sky();render();
if(!inClaude){navigator.serviceWorker?.register('sw.js').catch(()=>{});navigator.storage?.persist?.()}
else if(window.claude?.use)(async()=>{try{const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);if(!db||!user)return;
 col=db.collection('data/users/'+await user.id());col.onSnapshot(s=>{cloud=true;const n={};s.docs.forEach(d=>{const v=clean(d.data());if(v)n[d.id]=v});const same=JSON.stringify(Object.entries(n).sort())===JSON.stringify(Object.entries(data).sort());data=n;if(!same&&!/^(INPUT|SELECT)$/.test(document.activeElement?.tagName))render()},()=>toast('Non riesco a leggere i dati. Riapri la pagina.'))}catch{}})();
