'use strict';
const $ = s => document.querySelector(s);
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const colors = ['#e54228','#1165d8','#04815f','#8a4bb6','#c86203','#b92a72','#00889a','#5555be','#647923','#414542','#aa4642','#18719b','#704495','#197447','#ab4a15'];
const titles = {industry:'industries',workflow:'workflows',model:'models',role:'roles'};
const roles = {
 'Assistant':'A person decides what to do with the output.',
 'Workflow automation':'The product carries out several steps for one organization.',
 'Shared system':'Multiple parties use a common record, verification process or payment mechanism.',
 'Operator or marketplace':'The company delivers the service itself or runs a marketplace.'
};
const groups=DATA.groups, rows=DATA.rows;
const dialog=$('#drawer'), search=$('#search'), line=$('#line'), results=$('#results');
const byName=(a,b)=>a.name.localeCompare(b.name,'en',{sensitivity:'base'});
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
const badge=(n)=>String(n+1).padStart(2,'0');
const plural=n=> n===1?'startup':'startups';
let state, visible=[], lastFocus, resizeTimer;
const defaultState={by:'industry',view:'map',line:'',q:'',company:'',about:false};
function readState(){
  const p=new URLSearchParams(location.hash.slice(1));
  const by = Object.hasOwn(groups,p.get('by'))?p.get('by'):'industry';
  state={by,view:p.get('view')==='list'?'list':'map',line:groups[by].find(k=>slug(k)===p.get('line'))||'',
    q:p.get('q')||'',company:p.get('company')||'',about:p.has('about')};
}
function save(push=false){
  const p = new URLSearchParams();
  for(const [k,v] of Object.entries(state))if(v!==defaultState[k])p.set(k,k==='line'?slug(v):v);
  const url=location.href.split('#')[0]+(p.size?'#'+p.toString():'');
  history[push?'pushState':'replaceState'](null,'',url);
}
function go(changes, push=false){
  Object.assign(state,changes);
  save(push);render();
}
function topOfMap(){
  if($('.tools').getBoundingClientRect().top<=1)window.scrollTo(0,$('header').offsetHeight);
}
function chooseLine(value){
  go({line:value===state.line?'':value});topOfMap();
}
function reset(){
  go({line:'',q:''});topOfMap();
}
function buildRoute(key,items) {
  const index=groups[state.by].indexOf(key);
  const count=items.length;
  const heading='<button class="routehead" aria-label="'+esc((key===state.line?'Show all '+titles[state.by]:'Only '+key))+'" data-line="'+esc(key)+'"><span class="badge">'+(index+1)+'</span><span class="headtext"><b>'+esc(key)+'</b><small>'+count+' '+plural(count)+'</small></span></button>';
  const listing=state.view==='list';
  const body=listing? items.map(r=>'<button class="entry" data-id="'+r.id+'"><b>'+esc(r.name)+'</b><span>'+esc(r.work)+'</span><small>'+esc(state.by==='role'?r.industry:r.role)+'</small><span aria-hidden="true">→</span></button>').join(''):'<div class="tracks"></div>';
  const section=document.createElement('section');
  section.className=listing?'listing':'route';
  section.setAttribute('aria-label',key);
  section.style.setProperty('--color',colors[index]);
  section.innerHTML=heading+body;
  results.append(section);
  if(!listing)draw(section.lastElementChild,items);
}
const measure=document.createElement('canvas').getContext('2d');
function draw(parent,items) {
  const w=parent.clientWidth;
  const narrow=window.innerWidth<=700;
  const font=narrow?13:14;
  measure.font='500 '+font+'px "Helvetica Neue",Helvetica,Arial,sans-serif';
  // A station owns the space between its two same-side neighbours.
  // Use staggered labels, with a wider margin at the two ends.
  const pad=narrow?41:51;
  const capacity=Math.max(3,1+Math.floor((w-2*pad)/(narrow?41:44)));
  const nTracks=Math.ceil(items.length/capacity);
  let cursor=0;
  for(let row=0;row<nTracks;row++){
    const n=Math.ceil((items.length-cursor)/(nTracks-row));
    const part=items.slice(cursor,cursor+n);
    const dx=Math.min(116,(w-2*pad)/Math.max(1,n-1));


    const labels=part.map((r,i)=>{
      const x=pad+i*dx;
      const width=Math.min(Math.floor(2*dx-6),Math.floor(Math.min(w-x,x)*2)-1);
      const name=r.name.replace(' (Beam AI)','').replace(' (Operator)','');
      const approx=measure.measureText(name).width;
      const lines=approx<=width-2?1:Math.max(2,Math.ceil(approx/(width-6)));
      return {r,i,x,width,name,lines};
    });
    const reserve=parity=>Math.max(1,...labels.filter(a=>a.i%2===parity).map(a=>a.lines))*(font+2)+20;
    const up=reserve(0), bottom=reserve(1);
    // At the bend the two adjacent labels must face away from the tracks.
    const turn=2*Math.round((n*.47-(1-row%2))/2)+(1-row%2), bend=n>=6?16:0;
    const y1=up+((row%2)?bend:0),y2=up+((row%2)?0:bend);
    const mid=pad+(turn-.5)*dx, end=labels[n-1].x;
    const path=bend?'M'+pad+' '+y1+'H'+(mid-18)+' C'+(mid-2)+' '+y1+' '+(mid+2)+' '+y2+' '+(mid+18)+' '+y2+' H'+end:'M'+pad+' '+y1+'H'+end;
    const track=document.createElement('div');
    track.className='track';
    track.style.height=up+bottom+bend+'px';
    track.innerHTML='<svg aria-hidden="true"><path d="'+path+'"/></svg>'+labels.map(({r,i,x,width,name})=>{
      const y=i<turn?y1:y2;
      return '<button type="button" class="stop '+(i%2?'down':'')+'" style="left:'+x+'px;top:'+y+'px" data-id="'+r.id+'" aria-label="'+esc(r.name)+'"><i></i><span style="width:'+width+'px">'+esc(name)+'</span></button>';
    }).join('');
    parent.append(track);
    cursor+=n;
  }
}
function render(){
  hidePreview();
  const {by,view,q}=state;
  if(search.value!==q)search.value=q;
  for (const attr of ['by','view'])document.querySelectorAll('[data-'+attr+']').forEach(el=>el.setAttribute('aria-pressed',el.dataset[attr]===state[attr]));
  const terms=q.trim().toLowerCase().split(/\s+/);
  const matching=rows.filter(r=>{
    const hay=[r.name,r.work,r.industry,r.workflow,r.model,r.role].join(' ').toLowerCase();
    return terms.every(t=>hay.includes(t));
  });
  line.innerHTML='<option value="">All '+titles[by]+'</option>'+groups[by].map(k=>'<option value="'+esc(k)+'">'+esc(k)+' ('+matching.filter(r=>r[by]===k).length+')</option>').join('');
  line.value=state.line;
  $('#clear').hidden=!(q||state.line);
  visible=[];results.replaceChildren();
  for(const key of groups[by]){
    if(state.line&&state.line!==key)continue;
    const items=matching.filter(r=>r[by]===key).sort(byName);
    visible.push(...items);
    if(items.length)buildRoute(key,items);
  }
  const status=visible.length+' of '+rows.length+' startups';
  $('#live').textContent=status;
  const tips={
    industry:'Each line is an industry. Select a stop to explore a startup.',
    workflow:'Each line groups companies by their primary task.',
    role:'Each line shows how much of the work a company takes on.',
    model:'The research records a pricing model for '+rows.filter(r=>r.model!=='Undisclosed').length+' of '+rows.length+' companies.'
  };
  $('#keytext').textContent=q||state.line?status: view==='list'?'Select a company to read its profile and see the source notes.':tips[by];
  if(!visible.length)results.innerHTML='<div class="empty"><h2>No matching startups</h2><p>Try a different search or remove the line filter.</p><button data-reset>Show all companies</button></div>';
}
function openPanel(label,html) {
  hidePreview();
  if(!dialog.open)lastFocus=document.activeElement;
  $('#rail-title').textContent=label;
  $('#panel').innerHTML=html;
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  $('#dismiss').focus({preventScroll:true});
}
function showCompany(r,push=false){
  if(!r)return;
  state.company=slug(r.name);state.about=false;
  if(push||location.hash)save(push);
  const key=r[state.by], i=groups[state.by].indexOf(key);
  const pos=visible.indexOf(r);
  const text={direct:'The directory links to a company page or a specific report.',directory:'The reference is a directory or roundup. It may cover several companies.',unclear:'The scope of this reference is unclear. This entry needs review.',mismatch:'The archived reference appears to describe another company. The link has been withheld pending review.'};
  const info=(title,value,detail='')=>'<div><dt>'+title+'</dt><dd>'+esc(value)+(detail?'<small>'+esc(detail)+'</small>':'')+'</dd></div>';
  const source=r.url?'<a class="ref" target="_blank" rel="noopener noreferrer" href="'+esc(r.url)+'">'+esc(new URL(r.url).hostname.replace(/^www\./,''))+' ↗</a>':'Reference mismatch';
  const prev=visible[pos-1], next=pos>=0&&visible[pos+1];
  openPanel('Line '+badge(i)+' / '+key,
    '<div class="stripe" style="--color:'+colors[i]+'"></div><h2 id="panel-title">'+esc(r.name)+'</h2>'+
    '<p class="lead">'+esc(r.work)+'</p><dl>'+
    info('Industry',r.industry)+info('Primary task',r.workflow)+info('Responsibility',r.role,roles[r.role])+
    info('Business model',r.model==='Undisclosed'?'Not recorded':r.model,r.terms)+info('Funding note',r.funding)+'</dl>'+
    '<p class="eyebrow">Directory reference · #'+String(r.id).padStart(3,'0')+'</p><p>'+source+'</p>'+
    '<p class="note">'+text[r.kind]+' Profile and funding details are from the December 2026 research notes and have not been independently verified.</p>'+
    '<div class="panel-actions"><button id="copy"><svg><use href="#chain"/></svg>Copy link</button>'+
    '<button '+(prev?'data-next="'+prev.id+'"':'disabled')+'>← Prev</button><button '+(next?'data-next="'+next.id+'"':'disabled')+'>Next →</button></div>');
}
function showAbout(push=false) {
  state.about=true;state.company='';if(push)save(true);
  openPanel('December 28, 2026','<h2 id="panel-title">About the map</h2>'+
  '<p class="lead">The map covers 133 companies in nine industries and 12 that work across industries.</p>'+
  '<p>Each stop represents one company. Select a line name to isolate it. Companies are alphabetical within each line. Distance, line length and position have no market meaning.</p>'+
  '<h3 class="eyebrow">Who is included</h3><p>This snapshot draws on a December 28, 2026 Gemini Deep Research directory of 145 companies active, founded or funded during 2024–26. It covers operational work and includes acquired companies. Consumer apps, general chat assistants, coding tools and generic marketing bots were outside the brief.</p>'+
  '<p>These counts describe the sample. They cannot tell us how much of a market each company serves or whether a gap is a business opportunity.</p>'+
  '<h3 class="eyebrow">How to read the lines</h3><p>Industry and responsibility follow the original research. Primary task and business model are editorial labels based on the descriptions and pricing notes. A company may do many things. The map assigns one label per view.</p>'+
  '<dl>'+Object.entries(roles).map(([role,detail])=>'<div><dt>'+esc(role)+'</dt><dd>'+esc(detail)+'</dd></div>').join('')+'</dl>'+
  '<p>“Undisclosed” means the pricing model was missing or unclear in the research. The Operations group covers products that span several tasks or have limited descriptions. A quoted price alone does not establish how a product is billed.</p>'+
  '<h3 class="eyebrow">Source quality</h3><p>The original references include trade publications, company statements, funding trackers and directories. Some links cover several firms. Six appear to point to another company and are flagged in the profiles and CSV. The profiles and reported funding figures have not been independently verified.</p>'+
  '<p><a href="ai-at-work.csv" download>Download all 145 records (.csv) ↓</a> · <a href="https://github.com/sptr11/vertical-ai-agents">GitHub ↗</a></p>'+
  '<h3 class="eyebrow">Design</h3><p>Original route diagrams inspired by the lines and stations in John Walley’s <a href="https://github.com/johnwalley/d3-tube-map" target="_blank" rel="noopener">d3-tube-map ↗</a>.</p>');
}
function closePanel(){
  dialog.close();state.company='';state.about=false;save();
  if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
}
function loadURL(){
  if(dialog.open)dialog.close();
  readState();render();
  if(state.about)showAbout();
  else if(state.company)showCompany(rows.find(r=>slug(r.name)===state.company));
}
document.querySelectorAll('[data-by]').forEach(b=>b.onclick=()=>{
  if(b.dataset.by!==state.by){go({by:b.dataset.by,line:''});topOfMap()}
});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{go({view:b.dataset.view});topOfMap()});
line.onchange=()=>chooseLine(line.value);
$('#clear').onclick=reset;
search.oninput=()=>{go({q:search.value});topOfMap()};
results.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.id)showCompany(rows[+b.dataset.id-1],true);
  if(b.dataset.line)chooseLine(b.dataset.line);
  if(b.hasAttribute('data-reset'))reset();
};
$('#method').onclick=()=>showAbout(true);
$('#dismiss').onclick=closePanel;
dialog.oncancel=e=>{e.preventDefault();closePanel()};
dialog.onclick=async e=>{
  if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)return closePanel();
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.next)showCompany(rows[+b.dataset.next-1]);
  if(b.id==='copy'){
    try{await navigator.clipboard.writeText(location.href);b.textContent='Copied ✓'}
    catch{window.prompt('Copy the profile link',location.href)}
  }
};
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(dialog.open){
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      const target=visible.findIndex(r=>slug(r.name)===state.company);
      if(target>=0)showCompany(visible[target+(e.key==='ArrowRight'?1:-1)]);
    }
  }else if(e.key==='/'&&e.target!==search){e.preventDefault();search.focus();search.select()}
});
window.addEventListener('popstate',loadURL);
let priorWidth=window.innerWidth;
window.addEventListener('resize',()=>{
  if(window.innerWidth===priorWidth)return;
  priorWidth=window.innerWidth;clearTimeout(resizeTimer);resizeTimer=setTimeout(render,90);
});
// Show a short, non-interactive reading preview before opening the full entry.
const preview=document.createElement('aside');
preview.className='preview';
preview.hidden=true;
preview.setAttribute('aria-hidden','true');
document.body.append(preview);
let previewTimer;
function hidePreview(){
  clearTimeout(previewTimer);preview.hidden=true;
}
function peek(button, delay){
  hidePreview();
  if(!button || window.innerWidth<720 || dialog.open)return;
  previewTimer=setTimeout(()=>{
    if(!button.isConnected||dialog.open)return;
    const r=rows[+button.dataset.id-1];
    const spot=button.getBoundingClientRect();
    preview.style.setProperty('--color',getComputedStyle(button).getPropertyValue('--color'));
    preview.innerHTML='<div class="eyebrow">'+esc(r.workflow)+' / '+esc(r.role)+'</div><b>'+esc(r.name)+'</b><p>'+esc(r.work)+'</p>';
    preview.hidden=false;
    const x=Math.min(innerWidth-preview.offsetWidth-14,Math.max(14,spot.left+(spot.width-preview.offsetWidth)/2));
    const down=button.classList.contains('down');
    const lift=spot.top-preview.offsetHeight-(down?10:43);
    const y=lift>$('.tools').getBoundingClientRect().bottom?lift:spot.bottom+(down?43:10);
    preview.style.left=x+'px';
    preview.style.top=y+'px';
  },delay);
}
results.addEventListener('pointerover',e=>{
  const b=e.target.closest('.stop');
  if(e.pointerType==='mouse'&&b&&!b.contains(e.relatedTarget))peek(b,220);
});
results.addEventListener('pointerout',e=>{
  const b=e.target.closest('.stop');
  if(b&&!b.contains(e.relatedTarget))hidePreview();
});
results.addEventListener('focusin',e=>{
  if(e.target.matches('.stop:focus-visible'))peek(e.target,150);
});
results.addEventListener('focusout',hidePreview);
window.addEventListener('scroll',hidePreview,{passive:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape')hidePreview()});
loadURL();
