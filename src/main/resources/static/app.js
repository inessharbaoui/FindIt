const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const CATS=['Electronics','Keys','Bags','Documents','Clothing','Accessories','Other'];
const PAGES={overview:'Overview',lost:'Lost items',found:'Found items',matches:'Smart matches',claims:'My claims',stats:'Statistics',settings:'Settings'};
const pref=k=>localStorage.getItem(k)||'';
const svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const NAV={overview:'M3 11l9-8 9 8M5 10v10h14V10',lost:'M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5',found:'M4 8h16v12H4zM4 8l3-4h10l3 4M9 14l2 2 4-4',matches:'M9 15l6-6M8 11l-3 3a4 4 0 005 5l3-3M16 13l3-3a4 4 0 00-5-5l-3 3',claims:'M6 3h9l4 4v14H6zM9 12h7M9 16h7',stats:'M5 20v-8M12 20V4M19 20v-11',settings:'M4 7h16M4 17h16M9 4v6M15 14v6'};
const ICON={Electronics:'M7 3h10v18H7zM11 18h2',Keys:'M8 11a4 4 0 100 8 4 4 0 000-8zM11 12l9-9M16 7l3 3',Bags:'M5 8h14l1 13H4zM9 8a3 4 0 016 0',Documents:NAV.claims,Clothing:'M8 4L3 8l3 4 2-1v10h8V11l2 1 3-4-5-4a4 3 0 01-8 0z',Accessories:'M12 7a5 5 0 100 10 5 5 0 000-10zM9 8l1-5h4l1 5M9 16l1 5h4l1-5',Other:'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9'};
let items=[],claims=[],matches=[],stats={};

async function api(path,method='GET',body){
  const r=await fetch('/api/v1'+path,{method,headers:{'Content-Type':'application/json'},body:body&&JSON.stringify(body)});
  const t=await r.text(),d=t?JSON.parse(t):null;
  if(!r.ok)throw new Error(d?.message||'Request failed ('+r.status+')');
  return d;
}
function toast(m){$('#toast').textContent=m;setTimeout(()=>$('#toast').textContent='',4000)}
const empty=m=>`<p class="empty">${m}</p>`;
const grid=(a,f,m)=>a.length?`<div class="grid">${a.map(f).join('')}</div>`:empty(m);
const photo=i=>/^https?:\/\/[^'"()\s]+$/.test(i.imageUrl||'')?`<div class="photo" style="background-image:url('${esc(i.imageUrl)}')"></div>`:`<div class="photo">${svg(ICON[i.category]||ICON.Other)}</div>`;
const card=i=>`<article class="card">${photo(i)}<span class="tag">${esc(i.category)}</span><span class="tag">${i.status=='OPEN'?(i.type=='LOST'?'Still missing':'Awaiting owner'):'Returned'}</span>
<h3>${esc(i.title)}</h3><div>${esc(i.location)}, ${esc(i.date)}</div><p>${esc(i.description)}</p>
${i.type=='FOUND'&&i.status=='OPEN'?`<button onclick="claimForm(${i.id})">Claim</button>`:''}<button class="alt" onclick="itemForm('${i.type}',${i.id})">Edit</button><button class="alt" onclick="removeItem(${i.id})">Delete</button></article>`;
const match=m=>`<article class="card"><div class="score" style="--p:${m.score}"><b>${m.score}%</b></div><h3>${esc(m.lost.title)}</h3><p>may be “${esc(m.found.title)}”</p>${m.reasons.map(r=>`<span class="tag">${esc(r)}</span>`).join('')}<br><button onclick="review(${m.lost.id},${m.found.id})">Review match</button></article>`;
const claim=c=>`<article class="card"><span class="tag">${esc(c.status.toLowerCase())}</span><h3>${esc(c.item.title)}</h3><div>${esc(c.name)}, ${esc(c.createdAt.slice(0,10))}</div><p>${esc(c.proof)}</p>
${pref('admin')&&c.status=='PENDING'?`<button onclick="decide(${c.id},'APPROVED')">Approve</button><button class="alt" onclick="decide(${c.id},'REJECTED')">Reject</button>`:''}</article>`;
const figures=()=>`<div class="stats">${[['lost','Lost items'],['found','Found items'],['recovered','Recoveries'],['pending','Pending claims']].map(([k,l])=>`<div><b>${stats[k]}</b>${l}</div>`).join('')}</div>`;
const shown=()=>matches.filter(m=>m.score>=(+pref('min')||40));

function render(){
  const p=PAGES[location.hash.slice(1)]?location.hash.slice(1):'overview';
  $('#nav').innerHTML=Object.entries(PAGES).map(([k,v])=>`<a href="#${k}" class="${k==p?'on':''}">${svg(NAV[k])}${v}</a>`).join('');
  const head=`<header><h2>${PAGES[p]}</h2><div><button onclick="itemForm('LOST')">Report lost item</button><button onclick="itemForm('FOUND')">Report found item</button></div></header>`;
  let h='';
  if(p=='overview')h=`<div class="hero"><div><h1>Lost something? Let’s bring it home.</h1><p>Report it once and FindIt compares it with everything found on campus.</p><a class="cta" href="#found">Browse found items</a></div><div class="photos"><img src="drawer.jpg" alt="Drawer full of small belongings"><img src="hero.jpg" alt="Shelves of tagged lost property"></div></div>${figures()}
  <h3>Match suggestions</h3>${grid(shown().slice(0,3),match,'No suggestions yet.')}
  <h3>Recently reported</h3>${grid(items.slice(0,4),card,'Nothing reported yet. Use the buttons above.')}
  <h3>Recent claim activity</h3>${grid(claims.slice(0,3),claim,'No claims yet.')}`;
  if(p=='lost'||p=='found')h=`<div class="filters"><input id="q" placeholder="Search title, description, place" oninput="filter()"><select id="cat" onchange="filter()"><option value="">All categories</option>${CATS.map(c=>`<option>${c}</option>`).join('')}</select></div><div id="list"></div>`;
  if(p=='matches')h=grid(shown(),match,'No matches. Report both lost and found items to compare them.');
  if(p=='claims'){const mine=pref('admin')?claims:claims.filter(c=>c.email.toLowerCase()==pref('email').toLowerCase());
    h=grid(mine,claim,'No claims to show. Set your email in Settings.')}
  if(p=='stats')h=figures()+'<h3>Reports by category</h3>'+CATS.map(c=>{const n=items.filter(i=>i.category==c).length;return `<label>${c}: ${n}<br><meter style="width:100%" max="${items.length||1}" value="${n}"></meter></label>`}).join('');
  if(p=='settings')h=`<form onsubmit="saveSettings(event)"><label>Your email<input name="email" type="email" value="${esc(pref('email'))}"></label><label>Minimum match score<input name="min" type="number" min="40" max="100" value="${esc(pref('min')||40)}"></label><label><input style="width:auto" type="checkbox" name="admin" ${pref('admin')?'checked':''}> Administrator view (demo only)</label><button>Save settings</button></form>`;
  $('#main').innerHTML=head+h;
  if($('#list'))filter();
}
function filter(){
  const t=location.hash.slice(1).toUpperCase(),q=$('#q').value.toLowerCase(),c=$('#cat').value;
  $('#list').innerHTML=grid(items.filter(i=>i.type==t&&(!c||i.category==c)&&(i.title+i.description+i.location+i.color).toLowerCase().includes(q)),card,'No items match this view.');
}
async function load(){
  $('#main').innerHTML=empty('Loading…');
  try{[items,claims,matches,stats]=await Promise.all(['/items','/claims','/matches','/stats'].map(p=>api(p)));render()}
  catch(e){$('#main').innerHTML=empty(esc(e.message)+'<br><button onclick="load()">Try again</button>')}
}
function open_(html,send){
  const d=$('#dlg');
  d.innerHTML=`<form>${html}<p class="err" role="alert"></p><button>Save</button><button type="button" class="alt" onclick="dlg.close()">Cancel</button></form>`;
  d.querySelector('form').onsubmit=async e=>{e.preventDefault();const b=e.submitter;b.disabled=true;
    try{await send(Object.fromEntries(new FormData(e.target)));d.close();toast('Saved');load()}catch(x){d.querySelector('.err').textContent=x.message;b.disabled=false}};
  d.showModal();
}
const field=(n,l,v='',t='text',x='required')=>`<label>${l}<input name="${n}" type="${t}" value="${esc(v)}" ${x}></label>`;
function itemForm(type,id){
  const i=items.find(x=>x.id==id)||{};
  open_(`<h3>${id?'Edit':'Report'} ${type.toLowerCase()} item</h3>${field('title','Title',i.title)}<label>Category<select name="category">${CATS.map(c=>`<option ${c==i.category?'selected':''}>${c}</option>`).join('')}</select></label>
  ${field('color','Colour',i.color)}${field('location','Location',i.location)}${field('date','Date',i.date,'date')}<label>Description<textarea name="description" maxlength="500" required>${esc(i.description)}</textarea></label>
  ${field('contact','Contact email',i.contact||pref('email'),'email')}${field('imageUrl','Photo link (optional)',i.imageUrl,'url','')}`,
  v=>api('/items'+(id?'/'+id:''),id?'PUT':'POST',{...v,type}));
}
function claimForm(id){
  open_(`<h3>Claim this item</h3>${field('name','Your name')}${field('email','Email',pref('email'),'email')}<label>Proof of ownership<textarea name="proof" minlength="10" maxlength="500" required></textarea></label>`,
  async v=>{await api(`/items/${id}/claims`,'POST',v);localStorage.setItem('email',v.email)});
}
function review(a,b){
  const d=$('#dlg');
  d.innerHTML=`<div class="grid">${[a,b].map(id=>card(items.find(i=>i.id==id))).join('')}</div><button class="alt" onclick="dlg.close()">Close</button>`;
  d.querySelectorAll('.card button').forEach(x=>x.addEventListener('click',()=>d.close(),true));
  d.showModal();
}
async function act(path,method){try{await api(path,method);toast('Done');load()}catch(e){toast(e.message)}}
const removeItem=id=>confirm('Delete this item and its claims?')&&act('/items/'+id,'DELETE');
const decide=(id,s)=>act(`/claims/${id}?status=${s}`,'PUT');
function saveSettings(e){e.preventDefault();const f=new FormData(e.target);for(const k of ['email','min','admin'])localStorage.setItem(k,f.get(k)||'');toast('Settings saved')}
onhashchange=render;load();
