// Routing, navigation, home, lecture pages, language and theme.
{
const $=s=>document.querySelector(s),main=$('#main'),side=$('#side'),tip=$('#tip'),root=document.documentElement;
LANG=store.get('lang','ar');let done=new Set(store.get('done',[]).filter(x=>/^s-/.test(x)));let cur='';let FL=0;
const LX=LEC.filter(Boolean);
const secs=l=>l.secs.map((s,i)=>({...s,i})).filter(s=>s.body).map((s,k)=>({...s,id:`s-${l.n}-${k+1}`,k:k+1}));
const NAV=[['home','home','الرئيسية','Home'],['quiz','quiz','الأسئلة','Quiz'],['cards','cards','فلاش كاردز','Cards'],['past','clock','تجميعات','Past'],['sum','pencil','مراجعة','Review'],['terms','book','الاختصارات','Terms']];
const dark=()=>root.dataset.theme?root.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;
function chrome(){
  root.lang=LANG;root.dir=t('rtl','ltr');
  document.querySelectorAll('[data-ar]').forEach(e=>e.textContent=t(e.dataset.ar,e.dataset.en));
  $('#nav').innerHTML=NAV.map(([r,i,a,e])=>`<a href="#${r}" class="${cur.split('-')[0]===r?'on':''}">${ic(i)}<span>${t(a,e)}</span></a>`).join('');
  $('#bLang').textContent=t('English','عربي');$('#bLang').setAttribute('aria-label',t('Switch to English','التبديل إلى العربية'));
  $('#bMenu').innerHTML=ic('menu');$('#bTheme').innerHTML=ic(dark()?'sun':'moon');$('#bTheme').setAttribute('aria-label',t(dark()?'الوضع الفاتح':'الوضع الداكن',dark()?'Light mode':'Dark mode'));
}
function toc(){
  const act=+cur.split('-')[1]||0;
  side.innerHTML=`<input id="find" type="search" placeholder="${t('ابحث في الشرح…','Search the lessons…')}" aria-label="${t('بحث','Search')}"><div id="hits"></div><div id="toc">${LX.map(l=>`<details ${l.n===act?'open':''}><summary>${l.n}. ${t(l.ar,l.en)}</summary>${secs(l).map(s=>`<a href="#${s.id}" data-id="${s.id}"><span class="ck">${done.has(s.id)?'✓':''}</span><span>${md(t(s.ar,s.en))}</span>${dot(s.id)}</a>`).join('')}</details>`).join('')}</div>`;
  dress($('#toc'));
}
const dot=id=>{const v=evOf(id).lv;return v===1||v===2?`<i class="dot l${v}" title="${t(...LVN[v])}"></i>`:''};
let IDX=null;
const norm=s=>s.toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي');
side.addEventListener('input',e=>{const q=norm(e.target.value.trim());$('#toc').hidden=!!q;const H=$('#hits');if(!q){H.innerHTML='';return}
  if(!IDX||IDX.l!==LANG){IDX={l:LANG,a:LX.flatMap(l=>secs(l).map(s=>({id:s.id,n:l.n,ti:t(s.ar,s.en),x:norm(s.ar+' '+s.en+' '+s.body().join(' ').replace(/<[^>]+>/g,' '))})))};}
  const r=IDX.a.filter(s=>s.x.includes(q)).sort((a,b)=>norm(b.ti).includes(q)-norm(a.ti).includes(q)).slice(0,30);
  H.innerHTML=r.length?r.map(s=>`<a href="#${s.id}"><span>${s.ti}<small>${t('الشابتر','Chapter')} ${s.n}</small></span></a>`).join(''):`<p>${t('ما لقيت نتيجة. جرّب كلمة ثانية.','Nothing found. Try another word.')}</p>`});
side.addEventListener('click',e=>{if(e.target.closest('a'))document.body.classList.remove('m')});
$('#bMenu').onclick=()=>document.body.classList.add('m');$('#scrim').onclick=()=>document.body.classList.remove('m');
addEventListener('keydown',e=>{if(e.key==='Escape'){document.body.classList.remove('m');tip.hidden=true}});

function home(){
  const all=LX.flatMap(secs),n=all.filter(s=>done.has(s.id)).length;const last=store.get('last','');
  const art=net(440,330,[['h',62,165,104,['المهاجم','Attacker'],'mask','bad'],['f',205,165,96,'Firewall','brick','or'],['c',360,50,130,'Confidentiality','lock','good'],['i',360,165,130,'Integrity','check','good'],['a',360,280,130,'Availability','server','good']],[['h','f','',{c:'bad',x:1}],['f','c','',{c:'good',line:1}],['f','i','',{c:'good',line:1}],['f','a','',{c:'good',line:1}]]);
  main.innerHTML=`<section class="hero"><div><div><h1>${t('منهج أمن المعلومات كامل، مشروح بالرسومات','The whole security course, explained with pictures')}</h1>
  <p>${t('11 شابتر بالترتيب، بنفس مصطلحات السلايدات وأمثلتها ودراسات الحالة. رسومات ومختبرات تجربها بنفسك، وكل اختصار مكتوب معناه، ولكل شابتر أسئلة وبطاقات ومراجعة سريعة.','Eleven chapters in order, using the slides\' own terms, examples and case studies. Diagrams and hands-on labs, every abbreviation spelled out, and questions, cards and a quick review for each chapter.')}</p>
  <div class="btns"><a class="btn p" href="#${last||'lec-1'}">${last?t('كمّل من حيث وقفت','Continue where you stopped'):t('ابدأ الشابتر الأول','Start chapter 1')}</a><a class="btn" href="#quiz">${t('اختبر نفسك','Test yourself')}</a></div></div><div class="art">${art}</div></div></section>
  <div class="wrap"><h2>${t('وش المهم؟ كيف تقرأ التصنيف','What matters most: how to read the labels')}</h2><p>${t('كل موضوع عليه تصنيف مبني على دليل: الأسئلة السابقة والهاند أوت النهائي حق الدكتور.','Every topic carries a label based on evidence: past questions and the doctor’s final handout.')}</p>${legend()}<div class="btns"><a class="btn p" href="#past">${t(`أسئلة السنوات السابقة (${PQS.length})`,`Past questions (${PQS.length})`)}</a><a class="btn" href="#quiz-p">${t('اختبار من السنوات السابقة','Quiz from past questions')}</a></div><h2>${t('الشباتر','Chapters')}</h2><p>${t(`خلّصت ${n} من ${all.length} موضوع.`,`You finished ${n} of ${all.length} topics.`)}</p><div class="lecs">${LX.map(l=>{const s=secs(l),d=s.filter(x=>done.has(x.id)).length;return `<a class="lec" data-ch="${l.n}" href="#lec-${l.n}"><span class="n">${l.n}</span><h3>${t(l.ar,l.en)}</h3><p>${md(t(l.da,l.de))}</p><span class="bar"><i style="width:${d/s.length*100}%"></i></span><small>${t(`${d} من ${s.length} موضوع`,`${d} of ${s.length} topics`)} · <b class="imp">${t(`${s.filter(x=>evOf(x.id).lv===1).length} مهم جدا`,`${s.filter(x=>evOf(x.id).lv===1).length} very important`)}</b></small></a>`}).join('')}</div>
  <h2>${t('كيف تذاكر من هنا','How to study here')}</h2>${flow([['اقرأ','Read'],['اقرأ الموضوع مع رسوماته وجداوله','Go through a topic with its figures and tables']],[['جرّب','Try'],['استخدم المختبرات والتدريبات داخل الشرح','Use the labs and drills inside the lesson']],[['علّم','Mark'],['اضغط «خلّصت هذا الموضوع» عشان يتسجل تقدمك','Press "Mark as done" to record your progress']],[['راجع','Review'],['حل الأسئلة والبطاقات، واختم بالمراجعة السريعة','Do the questions and cards, then the quick review']])}</div>`;
  main.querySelectorAll('.art .ar.good').forEach(e=>e.style.stroke='#8fe0b0');main.querySelectorAll('.art .bad.ar,.art .ah.bad').forEach(e=>{e.style.stroke='#ffb3a8';if(e.matches('.ah'))e.style.fill='#ffb3a8'});
  dress(main);
}
function lec(n){
  const l=LEC[n],ss=secs(l);let k=0;REG.length=0;
  main.innerHTML=`<div class="lh"><div class="wrap"><h1>${t('الشابتر','Chapter')} ${n}: ${t(l.ar,l.en)}</h1><p>${md(t(l.da,l.de))}</p><ol class="map">${ss.map(s=>`<li><a href="#${s.id}">${s.k}. ${md(t(s.ar,s.en))}${dot(s.id)}</a></li>`).join('')}</ol></div></div><div class="wrap">${fbar(ss)}`+
  l.secs.map(s=>{if(s.part)return `<h2 class="part">${t(...s.part)}</h2>`;const q=ss[k++];
    return `<section class="s" id="${q.id}" data-lv="${evOf(q.id).lv}"><div class="sh"><h2>${q.k}. ${md(t(q.ar,q.en))}${LANG==='ar'?`<span class="en"><bdi>${q.en}</bdi></span>`:''}</h2><span class="sl">${q.fr?t(...q.fr):`${t('السلايدات','Slides')} <bdi>${q.sl}</bdi>`}</span></div>${badge(q.id)}${s.body().join('')}${pqBox(q.id)}<button type="button" class="btn done ${done.has(q.id)?'on':''}" data-done="${q.id}">${dl(q.id)}</button></section>`}).join('')+
  `<div class="btns" style="margin-top:32px"><a class="btn p" href="#quiz-${n}">${t(`أسئلة الشابتر ${n}`,`Chapter ${n} questions`)}</a><a class="btn" href="#sum-${n}">${t('مراجعة سريعة','Quick review')}</a><a class="btn" href="#cards-${n}">${t(`بطاقات الشابتر ${n}`,`Chapter ${n} cards`)}</a>${LEC[n+1]?`<a class="btn" href="#lec-${n+1}">${t('الشابتر اللي بعده','Next chapter')}</a>`:''}</div></div>`;
  hydrate(main);dress(main);filt();
}
// importance filter on a chapter page: 0 everything, 1 came in an exam, 2 exam or handout
const fbar=ss=>`<div class="fb"><b>${t('اعرض:','Show:')}</b><div class="seg">${[[0,t('الكل','Everything')],[2,t('المهم والمهم جدا','Important and up')],[1,t('اللي جا في الاختبارات','Came in exams')]].map(([k,x])=>`<button type="button" data-fl="${k}">${x} <bdi>(${ss.filter(s=>!k||(evOf(s.id).lv&&evOf(s.id).lv<=k)).length})</bdi></button>`).join('')}</div></div>`;
function filt(){main.querySelectorAll('.s[data-lv]').forEach(s=>s.hidden=!!FL&&!(+s.dataset.lv&&+s.dataset.lv<=FL));main.querySelectorAll('.part').forEach(p=>{let e=p.nextElementSibling,ok=false;while(e&&e.matches('.s')){if(!e.hidden)ok=true;e=e.nextElementSibling}p.hidden=!ok});main.querySelectorAll('[data-fl]').forEach(b=>{b.classList.toggle('on',+b.dataset.fl===FL);b.setAttribute('aria-pressed',+b.dataset.fl===FL)})}
main.addEventListener('click',e=>{const b=e.target.closest('[data-fl]');if(b){FL=+b.dataset.fl;filt()}});
const dl=id=>done.has(id)?t('✓ خلّصت هذا الموضوع','✓ Done'):t('خلّصت هذا الموضوع','Mark as done');
main.addEventListener('click',e=>{const b=e.target.closest('button[data-done]');if(!b)return;const id=b.dataset.done;done.has(id)?done.delete(id):done.add(id);store.set('done',[...done]);b.classList.toggle('on',done.has(id));b.textContent=dl(id);const c=side.querySelector(`[data-id="${id}"] .ck`);if(c)c.textContent=done.has(id)?'✓':''});

let view='';
function route(force){
  const r=(location.hash.slice(1)||'home');const [a,b]=r.split('-');cur=r;tip.hidden=true;
  const v=a==='s'||a==='lec'?'lec-'+(LEC[+b]?+b:1):r;
  if(v!==view||force){view=v;main.dataset.ch=v.startsWith('lec')?v.slice(4):'';
    if(v.startsWith('lec'))lec(+v.slice(4));else if(a==='quiz')QUIZ(main,b==='p'?'p':+b||0);else if(a==='past')PAST(main,+b||0);else if(a==='cards')CARDS(main,+b||0);else if(a==='sum')SUM(main,+b||0);else if(a==='terms')TERMS(main);else home();
    toc();if(!force||a!=='s')scrollTo(0,0)}
  chrome();if(a==='s'||a==='lec'){store.set('last',r)}
  if(a==='s'){const s=document.getElementById(r);if(s){if(s.hidden){FL=0;filt()}s.scrollIntoView();mark(r)}}
}
function mark(id){side.querySelectorAll('[data-id]').forEach(x=>x.classList.toggle('on',x.dataset.id===id))}
let tick=0;addEventListener('scroll',()=>{if(tick||!view.startsWith('lec'))return;tick=setTimeout(()=>{tick=0;let id='';main.querySelectorAll('.s').forEach(s=>{if(!s.hidden&&s.getBoundingClientRect().top<160)id=s.id});if(id){mark(id);store.set('last',id);cur=id}},200)},{passive:true});
addEventListener('hashchange',()=>route());
$('#bLang').onclick=()=>{LANG=t('en','ar');store.set('lang',LANG);const at=cur;const y=scrollY;route(true);if(at[0]==='s'){document.getElementById(at)?.scrollIntoView()}else scrollTo(0,y)};
$('#bTheme').onclick=()=>{const m=dark()?'light':'dark';root.dataset.theme=m;(()=>{try{localStorage.setItem('net363.theme',m)}catch(e){}})();chrome()};
// abbreviation popup
function pop(el){const a=abOf(el.dataset.k);if(!a)return;tip.innerHTML=`<b>${el.dataset.k.split('@')[0]} = ${a[0]}</b>${a[1]}`;tip.hidden=false;const r=el.getBoundingClientRect(),w=tip.offsetWidth,hh=tip.offsetHeight;
  tip.style.left=Math.max(12,Math.min(innerWidth-w-12,r.left+r.width/2-w/2))+'px';tip.style.top=(r.top-hh-8>66?r.top-hh-8:r.bottom+8)+'px'}
document.addEventListener('click',e=>{const a=e.target.closest('abbr[tabindex]');if(a)pop(a);else tip.hidden=true});
document.addEventListener('mouseover',e=>{const a=e.target.closest?.('abbr[tabindex]');if(a)pop(a);else if(!tip.contains(e.target))tip.hidden=true});
document.addEventListener('focusin',e=>{if(e.target.matches('abbr[tabindex]'))pop(e.target)});
route(true);
if(cur[0]==='s')document.getElementById(cur)?.scrollIntoView();
}
