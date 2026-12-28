// Routing, navigation, home, lecture pages, language and theme.
{
const $=s=>document.querySelector(s),main=$('#main'),side=$('#side'),tip=$('#tip'),root=document.documentElement;
LANG=store.get('lang','ar');let done=new Set(store.get('done',[]).filter(x=>/^s-/.test(x)));let cur='';
const LX=LEC.filter(Boolean);
const secs=l=>l.secs.map((s,i)=>({...s,i})).filter(s=>s.body).map((s,k)=>({...s,id:`s-${l.n}-${k+1}`,k:k+1}));
const NAV=[['home','home','الرئيسية','Home'],['review','list','المراجعة','Review'],['quiz','quiz','الأسئلة','Quiz'],['cards','cards','فلاش كاردز','Flashcards'],['terms','book','الاختصارات','Terms']];
const dark=()=>root.dataset.theme?root.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;
function chrome(){
  root.lang=LANG;root.dir=t('rtl','ltr');
  document.querySelectorAll('[data-ar]').forEach(e=>e.textContent=t(e.dataset.ar,e.dataset.en));
  $('#nav').innerHTML=NAV.map(([r,i,a,e])=>`<a href="#${r}" class="${cur.split('-')[0].replace('sql','review')===r?'on':''}">${ic(i)}<span>${t(a,e)}</span></a>`).join('');
  $('#bLang').textContent=t('English','عربي');$('#bLang').setAttribute('aria-label',t('Switch to English','التبديل إلى العربية'));
  $('#bMenu').innerHTML=ic('menu');$('#bTheme').innerHTML=ic(dark()?'sun':'moon');$('#bTheme').setAttribute('aria-label',t(dark()?'الوضع الفاتح':'الوضع الداكن',dark()?'Light mode':'Dark mode'));
}
function toc(){
  const act=cur.startsWith('sql')?0:+cur.split('-')[1]||0;
  side.innerHTML=`<input id="find" type="search" placeholder="${t('ابحث في الشرح…','Search the lessons…')}" aria-label="${t('بحث','Search')}"><div id="hits"></div><div id="toc">${LX.map(l=>`<details ${l.n===act?'open':''}><summary>${l.n}. ${t(l.ar,l.en)}</summary>${secs(l).map(s=>`<a href="#${s.id}" data-id="${s.id}"><span class="ck">${done.has(s.id)?'✓':''}</span><span>${md(t(s.ar,s.en))}</span></a>`).join('')}</details>`).join('')}<details ${cur.startsWith('sql')?'open':''}><summary>${t('مراجعة الأكواد: SQL','Code review: SQL')}</summary>${SQ.map((s,i)=>`<a href="#sql-${i+1}"><span class="ck"></span><span>${md(t(s.ar,s.en))}</span></a>`).join('')}</details></div>`;
  dress($('#toc'));
}
let IDX=null;
const norm=s=>s.toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي');
side.addEventListener('input',e=>{const q=norm(e.target.value.trim());$('#toc').hidden=!!q;const H=$('#hits');if(!q){H.innerHTML='';return}
  if(!IDX||IDX.l!==LANG){IDX={l:LANG,a:LX.flatMap(l=>secs(l).map(s=>({id:s.id,n:l.n,ti:t(s.ar,s.en),x:norm(s.ar+' '+s.en+' '+s.body().join(' ').replace(/<[^>]+>/g,' '))}))).concat(SQ.map((s,i)=>({id:'sql-'+(i+1),n:0,ti:t(s.ar,s.en),x:norm(s.ar+' '+s.en+' '+s.b().join(' ').replace(/<[^>]+>/g,' '))})))};}
  const r=IDX.a.filter(s=>s.x.includes(q)).sort((a,b)=>norm(b.ti).includes(q)-norm(a.ti).includes(q)).slice(0,30);
  H.innerHTML=r.length?r.map(s=>`<a href="#${s.id}"><span>${s.ti}<small>${s.n?t('المحاضرة','Lecture')+' '+s.n:t('مراجعة الأكواد','Code review')}</small></span></a>`).join(''):`<p>${t('ما لقيت نتيجة. جرّب كلمة ثانية.','Nothing found. Try another word.')}</p>`});
side.addEventListener('click',e=>{if(e.target.closest('a'))document.body.classList.remove('m')});
$('#bMenu').onclick=()=>document.body.classList.add('m');$('#scrim').onclick=()=>document.body.classList.remove('m');
addEventListener('keydown',e=>{if(e.key==='Escape'){document.body.classList.remove('m');tip.hidden=true}});

function home(){
  const all=LX.flatMap(secs),n=all.filter(s=>done.has(s.id)).length;const last=store.get('last','');
  const art=erd([{id:'S',n:'STUDENT',x:10,y:20,a:['*STU_NUM','STU_LNAME','STU_FNAME']},{id:'E',n:'ENROLL',x:10,y:190,a:['*#CLASS_CODE','*#STU_NUM','ENROLL_GRADE']},{id:'C',n:'CLASS',x:300,y:175,a:['*CLASS_CODE','CLASS_SECTION','CLASS_TIME','#CRS_CODE']},{id:'R',n:'COURSE',x:300,y:10,a:['*CRS_CODE','CRS_DESCRIPTION','CRS_CREDIT']}],
   [{a:'S',b:'E',l:'is written in',ca:'11',cb:'0N',sa:'b',sb:'t'},{a:'E',b:'C',l:'',ca:'0N',cb:'11'},{a:'R',b:'C',l:'generates',ca:'11',cb:'0N',sa:'b',sb:'t',dash:1}]);
  main.innerHTML=`<section class="hero"><div><div><h1>${t('منهج قواعد البيانات كامل، مشروح بالرسومات','The whole database course, explained with pictures')}</h1>
  <p>${t('ست محاضرات مشروحة بالترتيب، بنفس مصطلحات السلايدات وأمثلتها. الرسومات معاد رسمها، وكل اختصار مكتوب معناه، وبعد كل محاضرة أسئلة وبطاقات.','Six lectures in order, using the slides\' own terms and examples. Figures are redrawn, every abbreviation is spelled out, and each lecture has questions and cards.')}</p>
  <div class="btns"><a class="btn p" href="#${last||'lec-1'}">${last?t('كمّل من حيث وقفت','Continue where you stopped'):t('ابدأ المحاضرة الأولى','Start lecture 1')}</a><a class="btn" href="#review">${t('مراجعة سريعة','Quick review')}</a><a class="btn" href="#sql">${t('مراجعة الأكواد SQL','SQL code review')}</a><a class="btn" href="#quiz">${t('اختبر نفسك','Test yourself')}</a></div></div><div class="art">${art}</div></div></section>
  <div class="wrap"><h2>${t('المحاضرات','Lectures')}</h2><p>${t(`خلّصت ${n} من ${all.length} موضوع.`,`You finished ${n} of ${all.length} topics.`)}</p><div class="lecs">${LX.map(l=>{const s=secs(l),d=s.filter(x=>done.has(x.id)).length;return `<a class="lec" href="#lec-${l.n}"><span class="n">${l.n}</span><h3>${t(l.ar,l.en)}</h3><p>${md(t(l.da,l.de))}</p><span class="bar"><i style="width:${d/s.length*100}%"></i></span><small>${t(`${d} من ${s.length} موضوع`,`${d} of ${s.length} topics`)}</small></a>`}).join('')}</div>
  <h2>${t('كيف تذاكر من هنا','How to study here')}</h2>${flow([['اقرأ','Read'],['اقرأ الموضوع مع رسوماته وجداوله','Go through a topic with its figures and tables']],[['جرّب','Try'],['استخدم المختبرات والتدريبات داخل الشرح','Use the labs and drills inside the lesson']],[['علّم','Mark'],['اضغط «خلّصت هذا الموضوع» عشان يتسجل تقدمك','Press "Mark as done" to record your progress']],[['راجع','Review'],['حل الأسئلة وراجع البطاقات','Do the questions and flashcards']])}</div>`;
  main.querySelector('.art svg').querySelectorAll('.ln,.ci').forEach(e=>{e.style.stroke='#ffb75e';if(e.classList.contains('ci'))e.style.fill='var(--tealbg)'});
  main.querySelectorAll('.art .lb').forEach(e=>{e.style.fill='#ffd9a8';e.style.stroke='var(--tealbg)'});
  dress(main);
}
function lec(n){
  const l=LEC[n],ss=secs(l);let k=0;REG.length=0;
  main.innerHTML=`<div class="lh"><div class="wrap"><h1>${t('المحاضرة','Lecture')} ${n}: ${t(l.ar,l.en)}</h1><p>${md(t(l.da,l.de))}</p><ol class="map">${ss.map(s=>`<li><a href="#${s.id}">${s.k}. ${md(t(s.ar,s.en))}</a></li>`).join('')}</ol></div></div><div class="wrap">`+
  l.secs.map(s=>{if(s.part)return `<h2 class="part">${t(...s.part)}</h2>`;const q=ss[k++];
    return `<section class="s" id="${q.id}"><div class="sh"><h2>${q.k}. ${md(t(q.ar,q.en))}${LANG==='ar'?`<span class="en"><bdi>${q.en}</bdi></span>`:''}</h2><span class="sl">${t('السلايدات','Slides')} <bdi>${q.sl}</bdi></span></div>${s.body().join('')}<button type="button" class="btn done ${done.has(q.id)?'on':''}" data-done="${q.id}">${dl(q.id)}</button></section>`}).join('')+
  `<div class="btns" style="margin-top:32px"><a class="btn" href="#review-${n}">${t(`مراجعة المحاضرة ${n}`,`Lecture ${n} review`)}</a><a class="btn p" href="#quiz-${n}">${t(`أسئلة المحاضرة ${n}`,`Lecture ${n} questions`)}</a><a class="btn" href="#cards-${n}">${t(`بطاقات المحاضرة ${n}`,`Lecture ${n} cards`)}</a>${LEC[n+1]?`<a class="btn" href="#lec-${n+1}">${t('المحاضرة التالية','Next lecture')}</a>`:''}</div></div>`;
  hydrate(main);dress(main);
}
const dl=id=>done.has(id)?t('✓ خلّصت هذا الموضوع','✓ Done'):t('خلّصت هذا الموضوع','Mark as done');
main.addEventListener('click',e=>{const b=e.target.closest('button[data-done]');if(!b)return;const id=b.dataset.done;done.has(id)?done.delete(id):done.add(id);store.set('done',[...done]);b.classList.toggle('on',done.has(id));b.textContent=dl(id);const c=side.querySelector(`[data-id="${id}"] .ck`);if(c)c.textContent=done.has(id)?'✓':''});

let view='';
function route(force){
  const r=(location.hash.slice(1)||'home');const [a,b]=r.split('-');cur=r;tip.hidden=true;
  const v=a==='s'||a==='lec'?'lec-'+(LEC[+b]?+b:1):a==='review'?'review-'+(+b||0):r;
  if(v!==view||force){view=v;
    if(v.startsWith('lec'))lec(+v.slice(4));else if(a==='quiz')QUIZ(main,+b||0);else if(a==='cards')CARDS(main,+b||0);else if(a==='terms')TERMS(main);else if(a==='review')REVIEW(main,+b||0);else if(a==='sql')SQLR(main,+b||0);else home();
    toc();if(!force||a!=='s')scrollTo(0,0)}
  chrome();if(a==='s'||a==='lec'){store.set('last',r)}
  if(a==='s'){const s=document.getElementById(r);if(s){s.scrollIntoView();mark(r)}}
  if(a==='review'&&r.split('-')[2])document.getElementById(r)?.scrollIntoView();
}
function mark(id){side.querySelectorAll('[data-id]').forEach(x=>x.classList.toggle('on',x.dataset.id===id))}
let tick=0;addEventListener('scroll',()=>{if(tick||!view.startsWith('lec'))return;tick=setTimeout(()=>{tick=0;let id='';main.querySelectorAll('.s').forEach(s=>{if(s.getBoundingClientRect().top<160)id=s.id});if(id){mark(id);store.set('last',id);cur=id}},200)},{passive:true});
addEventListener('hashchange',()=>route());
$('#bLang').onclick=()=>{LANG=t('en','ar');store.set('lang',LANG);const at=cur;const y=scrollY;route(true);if(at[0]==='s'){document.getElementById(at)?.scrollIntoView()}else scrollTo(0,y)};
$('#bTheme').onclick=()=>{const m=dark()?'light':'dark';root.dataset.theme=m;(()=>{try{localStorage.setItem('cs311.theme',m)}catch(e){}})();chrome()};
// abbreviation popup
function pop(el){const a=ABBR[el.dataset.k];if(!a)return;tip.innerHTML=`<b>${el.dataset.k} = ${a[0]}</b>${a[1]}`;tip.hidden=false;const r=el.getBoundingClientRect(),w=tip.offsetWidth,hh=tip.offsetHeight;
  tip.style.left=Math.max(12,Math.min(innerWidth-w-12,r.left+r.width/2-w/2))+'px';tip.style.top=(r.top-hh-8>66?r.top-hh-8:r.bottom+8)+'px'}
document.addEventListener('click',e=>{const a=e.target.closest('abbr[tabindex]');if(a)pop(a);else tip.hidden=true});
document.addEventListener('mouseover',e=>{const a=e.target.closest?.('abbr[tabindex]');if(a)pop(a);else if(!tip.contains(e.target))tip.hidden=true});
document.addEventListener('focusin',e=>{if(e.target.matches('abbr[tabindex]'))pop(e.target)});
route(true);
if(cur[0]==='s')document.getElementById(cur)?.scrollIntoView();
}
