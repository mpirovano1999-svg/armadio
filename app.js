'use strict';
const CATS={Maglie:'👕',Camicie:'👔',Felpe:'🧶',Pantaloni:'👖',Gonne:'🩱',Vestiti:'👗',Giacche:'🧥',Scarpe:'👟',Borse:'👜',Accessori:'🧢'};
const SEASONS=['Primavera','Estate','Autunno','Inverno'];
const COLORS={Nero:[25,25,25],Bianco:[240,240,240],Grigio:[130,130,130],Beige:[215,195,160],Marrone:[110,70,45],Rosso:[190,35,40],Rosa:[230,140,170],Arancione:[235,130,40],Giallo:[235,205,60],Verde:[60,130,70],Azzurro:[110,175,225],Blu:[35,55,120],Viola:[120,70,150]};
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const iso=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const nice=s=>new Date(s+'T12:00').toLocaleDateString('it-IT',{day:'numeric',month:'long'});
const money=n=>n.toLocaleString('it-IT',{style:'currency',currency:'EUR'});

/* ---- dati: tutto in IndexedDB, sul telefono ---- */
const STORES=['items','outfits','days','trips'];
let db, S={items:[],outfits:[],days:[],trips:[]};
const req=r=>new Promise((ok,ko)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});
const done=t=>new Promise((ok,ko)=>{t.oncomplete=ok;t.onerror=t.onabort=()=>ko(t.error)});
async function load(){
  const o=indexedDB.open('armadio',1);
  o.onupgradeneeded=()=>STORES.forEach(s=>o.result.createObjectStore(s,{keyPath:'id'}));
  db=await req(o);
  for(const s of STORES) S[s]=await req(db.transaction(s).objectStore(s).getAll());
}
async function save(store,obj){
  const t=db.transaction(store,'readwrite');t.objectStore(store).put(obj);
  try{await done(t)}catch(e){alert('Salvataggio non riuscito: memoria del telefono piena?');throw e}
  const i=S[store].findIndex(x=>x.id===obj.id); i<0?S[store].push(obj):S[store][i]=obj;
}
async function del(store,id){
  const t=db.transaction(store,'readwrite');t.objectStore(store).delete(id);await done(t);
  S[store]=S[store].filter(x=>x.id!==id);
}

/* ---- utilizzi: un giorno ha id = data e l'elenco dei capi indossati ---- */
const wears=id=>S.days.filter(d=>d.items.includes(id)).length;
const item=id=>S.items.find(i=>i.id===id);
const photo=i=>`<div class="ph">${i.img?`<img src="${esc(i.img)}" alt="">`:CATS[i.cat]||'👕'}</div>`;
const card=(i,sel)=>`<button type="button" class="card${sel?' sel':''}" data-id="${esc(i.id)}">${photo(i)}<p>${i.fav?'★ ':''}${esc(i.name)}</p></button>`;
const thumbs=ids=>`<div class="thumbs">${ids.map(item).filter(Boolean).map(photo).join('')}</div>`;
async function wear(ids,date=iso()){
  const d=S.days.find(x=>x.id===date);
  await save('days',{id:date,items:[...new Set([...(d?d.items:[]),...ids])]});
}

/* ---- dialoghi ---- */
const dlg=$('#dlg');
function modal(html,setup){dlg.innerHTML=html;$$('[data-close]',dlg).forEach(b=>b.onclick=()=>dlg.close());setup&&setup(dlg);if(!dlg.open)dlg.showModal();dlg.scrollTop=0}
const close=()=>{dlg.close();render()};

/* ---- foto: ridimensiona, toglie lo sfondo uniforme, trova il colore ---- */
function loadImage(file){return new Promise((ok,ko)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{URL.revokeObjectURL(u);ok(im)};im.onerror=ko;im.src=u})}
function process(im,cut){
  const k=Math.min(1,700/Math.max(im.width,im.height)),w=Math.round(im.width*k),h=Math.round(im.height*k);
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,w,h);
  const d=x.getImageData(0,0,w,h),p=d.data,bg=new Uint8Array(w*h);
  if(cut){
    // riempimento dai bordi: rimuove i pixel simili allo sfondo dell'angolo vicino
    const ref=[0,w-1,(h-1)*w,w*h-1].map(n=>[p[n*4],p[n*4+1],p[n*4+2]]),q=[];
    const like=n=>ref.some(r=>Math.hypot(p[n*4]-r[0],p[n*4+1]-r[1],p[n*4+2]-r[2])<38);
    const push=n=>{if(!bg[n]&&like(n)){bg[n]=1;q.push(n)}};
    for(let i=0;i<w;i++){push(i);push((h-1)*w+i)}
    for(let j=0;j<h;j++){push(j*w);push(j*w+w-1)}
    while(q.length){const n=q.pop(),a=n%w;if(a>0)push(n-1);if(a<w-1)push(n+1);if(n>=w)push(n-w);if(n<w*(h-1))push(n+w)}
  }
  const votes={};
  for(let y=Math.round(h*.25);y<h*.75;y+=3)for(let a=Math.round(w*.25);a<w*.75;a+=3){
    const n=y*w+a;if(bg[n])continue;
    let best,bd=1e9;for(const [name,c2] of Object.entries(COLORS)){const e=Math.hypot(p[n*4]-c2[0],p[n*4+1]-c2[1],p[n*4+2]-c2[2]);if(e<bd){bd=e;best=name}}
    votes[best]=(votes[best]||0)+1;
  }
  if(cut){for(let n=0;n<w*h;n++)if(bg[n])p[n*4]=p[n*4+1]=p[n*4+2]=255;x.putImageData(d,0,0)}
  return {img:c.toDataURL('image/jpeg',.82),color:(Object.entries(votes).sort((a,b)=>b[1]-a[1])[0]||['Nero'])[0]};
}
const options=(list,v)=>list.map(o=>`<option${o===v?' selected':''}>${o}</option>`).join('');

function editItem(it){
  const n=it||{id:uid(),name:'',cat:'Maglie',color:'Nero',seasons:[],brand:'',price:'',fav:false,img:'',created:iso()};
  let img=n.img,source=null;
  modal(`<form><h2>${it?'Modifica capo':'Nuovo capo'}</h2>
  <div class="preview" id="pv">${photo(n)}</div>
  <div class="cols"><label class="btn">📷 Scatta<input id="cam" type="file" accept="image/*" capture="environment" hidden></label>
  <label class="btn alt">🖼 Galleria<input id="gal" type="file" accept="image/*" hidden></label></div>
  <label class="check"><input type="checkbox" id="cut"> Togli sfondo (funziona su sfondo a tinta unita)</label>
  <label>Nome<input name="name" value="${esc(n.name)}" placeholder="es. Camicia di lino"></label>
  <div class="cols"><label>Categoria<select name="cat">${options(Object.keys(CATS),n.cat)}</select></label>
  <label>Colore<select name="color">${options(Object.keys(COLORS),n.color)}</select></label>
  <label>Marca<input name="brand" value="${esc(n.brand)}"></label>
  <label>Prezzo €<input name="price" type="number" inputmode="decimal" min="0" step="0.01" value="${esc(n.price)}"></label></div>
  <label>Stagioni (nessuna = tutto l'anno)</label><div class="chips">${SEASONS.map(s=>`<button type="button" class="chip${n.seasons.includes(s)?' on':''}" data-s="${s}">${s}</button>`).join('')}</div>
  <label class="check"><input type="checkbox" name="fav"${n.fav?' checked':''}> Preferito ★</label>
  <div class="actions">${it?'<button type="button" class="btn alt" id="rm">Elimina</button>':''}<button type="button" class="btn alt" data-close>Annulla</button><button class="btn">Salva</button></div></form>`,d=>{
    const f=$('form',d);
    const apply=()=>{if(!source)return;const r=process(source,$('#cut',d).checked);img=r.img;f.color.value=r.color;$('#pv',d).innerHTML=photo({img})};
    for(const inp of $$('input[type=file]',d))inp.onchange=async()=>{if(!inp.files[0])return;try{source=await loadImage(inp.files[0]);apply()}catch{alert('Non riesco a leggere questa immagine.')}};
    $('#cut',d).onchange=apply;
    $$('[data-s]',d).forEach(b=>b.onclick=()=>b.classList.toggle('on'));
    if(it)$('#rm',d).onclick=async()=>{if(!confirm('Eliminare questo capo?'))return;await del('items',n.id);
      for(const s of ['outfits','days','trips'])for(const o of [...S[s]])if(o.items.includes(n.id))await save(s,{...o,items:o.items.filter(x=>x!==n.id),packed:(o.packed||[]).filter(x=>x!==n.id)});
      close()};
    f.onsubmit=async e=>{e.preventDefault();
      await save('items',{...n,img,name:f.name.value.trim()||f.cat.value+' '+f.color.value.toLowerCase(),cat:f.cat.value,color:f.color.value,brand:f.brand.value.trim(),price:f.price.value,fav:f.fav.checked,seasons:$$('[data-s].on',d).map(b=>b.dataset.s)});
      close()};
  });
}
function showItem(i){
  const w=wears(i.id),last=S.days.filter(d=>d.items.includes(i.id)).map(d=>d.id).sort().pop();
  modal(`<h2>${esc(i.name)}</h2><div class="preview">${photo(i)}</div>
  <p class="mut">${esc([i.cat,i.color,i.brand,i.seasons.join(', ')].filter(Boolean).join(' · '))}</p>
  <p>Indossato <b>${w}</b> ${w===1?'volta':'volte'}${last?` · ultima: ${nice(last)}`:''}</p>
  ${i.price?`<p>Costo per utilizzo: <b>${money(i.price/Math.max(w,1))}</b></p>`:''}
  <div class="actions"><button class="btn alt" data-close>Chiudi</button><button class="btn alt" id="ed">Modifica</button><button class="btn" id="wr">Indossato oggi</button></div>`,d=>{
    $('#ed',d).onclick=()=>editItem(i);
    $('#wr',d).onclick=async()=>{await wear([i.id]);close()};
  });
}

/* scelta multipla di capi, usata da outfit, calendario e valigie */
function pick(title,selected,onSave,{name,extra=''}={}){
  if(!S.items.length){alert('Prima aggiungi qualche capo.');return}
  const sel=new Set(selected);
  modal(`<h2>${title}</h2>${name!==undefined?`<label>Nome<input id="nm" value="${esc(name)}"></label>`:''}${extra}
  <div class="grid">${S.items.map(i=>card(i,sel.has(i.id))).join('')}</div>
  <div class="actions"><button class="btn alt" data-close>Annulla</button><button class="btn" id="ok">Salva</button></div>`,d=>{
    $$('.card',d).forEach(c=>c.onclick=()=>{const id=c.dataset.id;sel.has(id)?sel.delete(id):sel.add(id);c.classList.toggle('sel')});
    $('#ok',d).onclick=async()=>{await onSave([...sel],$('#nm',d)?.value.trim(),d);close()};
  });
}
const editOutfit=(o,ids=o?.items||[])=>pick(o?'Modifica outfit':'Nuovo outfit',ids,async(items,name)=>{
  if(items.length)await save('outfits',{id:o?.id||uid(),items,name:name||'Outfit '+(S.outfits.length+1)});
},{name:o?.name||''});

function suggest(){
  const m=new Date().getMonth(),season=m<2||m===11?'Inverno':m<5?'Primavera':m<8?'Estate':'Autunno';
  const pool=S.items.filter(i=>!i.seasons.length||i.seasons.includes(season));
  // tra i capi della categoria preferisce quelli messi meno
  const one=(...cats)=>{const l=pool.filter(i=>cats.includes(i.cat)).sort((a,b)=>wears(a.id)-wears(b.id));return l[Math.floor(Math.random()**2*l.length)]};
  const dress=one('Vestiti'),top=one('Maglie','Camicie','Felpe'),bottom=one('Pantaloni','Gonne');
  const base=dress&&(!top||!bottom||Math.random()<.3)?[dress]:[top,bottom];
  const list=[...base,one('Scarpe'),['Autunno','Inverno'].includes(season)?one('Giacche'):null].filter(Boolean);
  if(list.length<2){alert(`Servono più capi adatti a: ${season}.`);return}
  modal(`<h2>Idea per oggi · ${season}</h2><div class="grid">${list.map(i=>card(i)).join('')}</div>
  <div class="actions"><button class="btn alt" data-close>Chiudi</button><button class="btn alt" id="again">Un'altra</button><button class="btn alt" id="keep">Salva outfit</button><button class="btn" id="wr">Lo indosso</button></div>`,d=>{
    const ids=list.map(i=>i.id);
    $('#again',d).onclick=suggest;
    $('#keep',d).onclick=()=>editOutfit(null,ids);
    $('#wr',d).onclick=async()=>{await wear(ids);close()};
  });
}

/* ---- schermate ---- */
let tab='capi',filter='Tutti',query='',month=new Date(),day=iso();
const view=$('#view');
const empty=(icon,text)=>`<div class="empty"><p style="font-size:48px">${icon}</p><p>${text}</p></div>`;
const views={
capi(){
  view.innerHTML=S.items.length?`<input id="q" type="search" placeholder="Cerca nome, marca, colore…" value="${esc(query)}">
  <div class="chips">${['Tutti','★',...Object.keys(CATS)].map(c=>`<button class="chip${c===filter?' on':''}" data-f="${c}">${c}</button>`).join('')}</div><div id="list"></div>`
  :empty('👚','Il tuo armadio è vuoto.<br>Tocca + per fotografare il primo capo.');
  if(!S.items.length)return;
  const list=()=>{
    const q=query.toLowerCase();
    const l=S.items.filter(i=>(filter==='Tutti'||(filter==='★'?i.fav:i.cat===filter))&&[i.name,i.brand,i.color].join(' ').toLowerCase().includes(q));
    $('#list').innerHTML=l.length?`<div class="grid">${l.map(i=>card(i)).join('')}</div>`:empty('🔍','Nessun capo trovato.');
    $$('#list .card').forEach(c=>c.onclick=()=>showItem(item(c.dataset.id)));
  };
  $('#q').oninput=e=>{query=e.target.value;list()};
  $$('[data-f]').forEach(b=>b.onclick=()=>{filter=b.dataset.f;render()});
  list();
},
outfit(){
  view.innerHTML=`<p><button class="btn" id="sg">🎲 Cosa mi metto oggi?</button></p><h2>I tuoi outfit</h2>`+
  (S.outfits.map(o=>`<div class="box" data-id="${esc(o.id)}"><b>${esc(o.name)}</b>${thumbs(o.items)}<div class="row"><button class="btn" data-a="wear">Indossa oggi</button><button class="btn alt" data-a="edit">Modifica</button><button class="btn alt" data-a="del">Elimina</button></div></div>`).join('')||empty('✨','Tocca + per comporre un outfit.'));
  $('#sg').onclick=suggest;
  $$('.box [data-a]').forEach(b=>b.onclick=async()=>{const o=S.outfits.find(x=>x.id===b.closest('.box').dataset.id);
    if(b.dataset.a==='edit')return editOutfit(o);
    if(b.dataset.a==='wear'){await wear(o.items);b.textContent='✓ Segnato';return}
    if(confirm('Eliminare questo outfit?')){await del('outfits',o.id);render()}});
},
calendario(){
  const y=month.getFullYear(),m=month.getMonth(),first=(new Date(y,m,1).getDay()+6)%7,n=new Date(y,m+1,0).getDate();
  const d=S.days.find(x=>x.id===day);
  view.innerHTML=`<div class="row between"><button class="chip" id="prev">‹</button><b>${month.toLocaleDateString('it-IT',{month:'long',year:'numeric'})}</b><button class="chip" id="next">›</button></div>
  <div class="cal" style="margin-top:10px">${['L','M','M','G','V','S','D'].map(x=>`<span class="mut">${x}</span>`).join('')}${'<span></span>'.repeat(first)}
  ${Array.from({length:n},(_,i)=>{const k=iso(new Date(y,m,i+1));return `<button data-d="${k}" class="${S.days.some(x=>x.id===k&&x.items.length)?'worn':''} ${k===day?'sel':''}">${i+1}</button>`}).join('')}</div>
  <h2>${nice(day)}</h2><div class="box">${d?.items.length?thumbs(d.items):'<p class="mut">Niente registrato.</p>'}<button class="btn" id="editDay">Scegli i capi</button></div>`;
  $('#prev').onclick=()=>{month=new Date(y,m-1,1);render()};
  $('#next').onclick=()=>{month=new Date(y,m+1,1);render()};
  $$('[data-d]').forEach(b=>b.onclick=()=>{day=b.dataset.d;render()});
  $('#editDay').onclick=()=>pick('Indossati il '+nice(day),d?.items||[],items=>items.length?save('days',{id:day,items}):del('days',day));
},
valigie(){
  view.innerHTML=S.trips.map(t=>`<div class="box" data-id="${esc(t.id)}"><div class="row between"><b>${esc(t.name)}</b><span class="mut">${t.packed.length}/${t.items.length} in valigia</span></div>
  ${t.items.map(item).filter(Boolean).map(i=>`<label class="check"><input type="checkbox" value="${esc(i.id)}"${t.packed.includes(i.id)?' checked':''}> ${esc(i.name)}</label>`).join('')}
  <div class="row" style="margin-top:10px"><button class="btn alt" data-a="edit">Modifica</button><button class="btn alt" data-a="del">Elimina</button></div></div>`).join('')||empty('🧳','Tocca + per preparare la lista di un viaggio.');
  $$('.box').forEach(box=>{const t=S.trips.find(x=>x.id===box.dataset.id);
    $$('input',box).forEach(c=>c.onchange=async()=>{await save('trips',{...t,packed:$$('input:checked',box).map(x=>x.value)});render()});
    $$('[data-a]',box).forEach(b=>b.onclick=async()=>{if(b.dataset.a==='edit')return editTrip(t);if(confirm('Eliminare questa valigia?')){await del('trips',t.id);render()}});
  });
},
stats(){
  const it=S.items,value=it.reduce((s,i)=>s+(+i.price||0),0),used=it.filter(i=>wears(i.id));
  const group=key=>Object.entries(it.reduce((a,i)=>(a[i[key]]=(a[i[key]]||0)+1,a),{})).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`<p class="row between"><span>${esc(k)}</span><span class="mut">${v}</span></p><div class="bar" style="width:${v/it.length*100}%"></div>`).join('');
  const row=(l,f)=>l.map(i=>`<p class="row between"><span>${esc(i.name)}</span><span class="mut">${f(i)}</span></p>`).join('')||'<p class="mut">Ancora nessun dato.</p>';
  const never=it.filter(i=>!wears(i.id));
  view.innerHTML=it.length?`<div class="cols"><div class="box"><p class="big">${it.length}</p>capi</div><div class="box"><p class="big">${money(value)}</p>valore</div>
  <div class="box"><p class="big">${Math.round(used.length/it.length*100)}%</p>armadio usato</div><div class="box"><p class="big">${never.length}</p>mai indossati</div></div>
  <h2>I più indossati</h2><div class="box">${row([...used].sort((a,b)=>wears(b.id)-wears(a.id)).slice(0,5),i=>wears(i.id)+'×')}</div>
  <h2>Miglior costo per utilizzo</h2><div class="box">${row(used.filter(i=>i.price).sort((a,b)=>a.price/wears(a.id)-b.price/wears(b.id)).slice(0,5),i=>money(i.price/wears(i.id)))}</div>
  <h2>Mai indossati</h2><div class="box">${never.length?row(never,i=>esc(i.cat)):'<p class="mut">Li hai usati tutti.</p>'}</div>
  <h2>Per categoria</h2><div class="box">${group('cat')}</div><h2>Per colore</h2><div class="box">${group('color')}</div>`:empty('📊','Aggiungi dei capi per vedere le statistiche.');
}};
const editTrip=t=>pick(t?'Modifica valigia':'Nuova valigia',t?.items||[],async(items,name)=>{
  await save('trips',{id:t?.id||uid(),name:name||'Viaggio',items,packed:(t?.packed||[]).filter(x=>items.includes(x))});
},{name:t?.name||''});

function render(){
  views[tab]();
  $('#title').textContent={capi:'Armadio',outfit:'Outfit',calendario:'Calendario',valigie:'Valigie',stats:'Statistiche'}[tab];
  $$('nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
  $('#fab').hidden=!['capi','outfit','valigie'].includes(tab);
}

/* ---- impostazioni: installazione e backup ---- */
let installEvent=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvent=e});
$('#menuBtn').onclick=()=>{
  modal(`<h2>Installa sul telefono</h2>
  <p class="mut"><b>iPhone:</b> apri in Safari → Condividi → «Aggiungi alla schermata Home».<br><b>Android:</b> apri in Chrome → menu ⋮ → «Installa app».</p>
  ${installEvent?'<p><button class="btn" id="inst">Installa ora</button></p>':''}
  <h2>Backup</h2><p class="mut">Foto e dati restano solo su questo dispositivo. Salva ogni tanto una copia.</p>
  <div class="row"><button class="btn" id="exp">Esporta</button><label class="btn alt">Importa<input type="file" id="imp" accept=".json,application/json" hidden></label></div>
  <div class="actions"><button class="btn alt" data-close>Chiudi</button></div>`,d=>{
    if(installEvent)$('#inst',d).onclick=()=>{installEvent.prompt();installEvent=null;dlg.close()};
    $('#exp',d).onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download=`armadio-${iso()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)};
    $('#imp',d).onchange=async e=>{try{
      const data=JSON.parse(await e.target.files[0].text());
      if(!STORES.every(s=>Array.isArray(data[s])))throw 0;
      for(const s of STORES)for(const o of data[s])await save(s,o);
      close();
    }catch{alert('File di backup non valido.')}};
  });
};
$$('nav button').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render();scrollTo(0,0)});
$('#fab').onclick=()=>({capi:()=>editItem(),outfit:()=>editOutfit(),valigie:()=>editTrip()})[tab]();
load().then(render).catch(()=>view.innerHTML=empty('⚠️','Impossibile aprire l\'archivio. Esci dalla navigazione privata e riprova.'));
navigator.storage?.persist?.();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
