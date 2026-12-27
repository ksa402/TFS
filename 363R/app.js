const $=s=>document.querySelector(s),D=document;
const store={get(k,d){try{const v=localStorage.getItem('net363r.'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('net363r.'+k,JSON.stringify(v))}catch(e){}}};
let L=store.get('lang','en')==='ar'?1:0,A=store.get('ans',{}),F=store.get('flt',{s:'',w:''}),shown=30,busy=null;
const t=(en,ar)=>L?ar:en,x=a=>a[L];
const CH=[['Overview','نظرة عامة'],['IT Security Management','إدارة أمن المعلومات'],['Access Control','التحكم بالوصول'],['Security and Usability','الأمن وسهولة الاستخدام'],['Physical Security','الأمن المادي'],['User Authentication','مصادقة المستخدم'],['Operating System Security','أمن نظام التشغيل'],['Cryptography','التشفير'],['Firewalls and Intrusion Detection','الجدران النارية وكشف التسلل'],['Malware','البرامج الضارة'],['Legal and Ethical Aspects','الجوانب القانونية والأخلاقية']];
const SRC={h:['Handout','الهاند أوت'],k:['End of chapter','نهاية الشابتر'],q25:['Quizzes, summer 2025','كويزات صيف 2025'],f23:['Final, Dec 2023','فاينل ديسمبر 2023'],m23:['Midterm, Oct 2023','ميد أكتوبر 2023'],m442:['Midterm, term 442','ميد ترم 442'],q22:['Quiz, Oct 2022','كويز أكتوبر 2022'],f21:['Final 2021','فاينل 2021'],fo:['Older final','فاينل قديم'],mid:['Older midterm','ميد قديم'],qo:['Older quizzes','كويزات قديمة'],pm:['Midterm photo notes','تجميعة صور الميد'],rs:['Older review sheet','ملف مراجعة قديم'],cq:['Question sheet, chapters 1–3','ملف أسئلة شباتر 1 إلى 3'],hn:['Handwritten notes','ملاحظات بخط اليد'],sl:['Slides','السلايدات']};
const VIEW={focus:['Key points','أهم النقاط'],short:['Short handout','الملخص'],full:['Full handout','الهاند أوت كامل'],q:['Questions','الأسئلة'],list:['List questions','أسئلة عدّد'],tables:['Tables','جداول']};
const md=s=>s.replace(/&/g,'&amp;').replace(/(?<![\w-])([-d](?:[r-][w-][x-]){3}|[01]{8} XOR [01]{8})(?![\w-])/g,'<code>$1</code>').replace(/<(?!br>|\/?code>)/g,'&lt;').replace(/`(.+?)`/g,'<code>$1</code>').replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');

// ---------- abbreviations: spell each one out the first time it appears in a block ----------
const ABX={'MAC@8':['Message Authentication Code','رمز التحقق من الرسالة'],'IP@11':['Intellectual Property','الملكية الفكرية'],'ECC@11':['Essential Cybersecurity Controls','الضوابط الأساسية للأمن السيبراني']};
const ABK=Object.keys(ABBR).sort((a,b)=>b.length-a.length).map(k=>k.replace(/\//g,'\\/')).join('|');
const TOK=()=>new RegExp(`(?<![\\w-])(${ABK})(@\\d+)?(?![\\w])`,'g');
const keyOf=(m,ch)=>m[2]&&ABX[m[1]+m[2]]?m[1]+m[2]:!m[2]&&ABX[m[1]+'@'+ch]?m[1]+'@'+ch:m[1];
const abOf=k=>ABX[k]||ABBR[k],abTxt=k=>L?abOf(k)[0]+'، '+abOf(k)[1]:abOf(k)[0];
function dress(root){
  const seen=new Map(),w=D.createTreeWalker(root,4),list=[];while(w.nextNode())list.push(w.currentNode);
  for(const n of list){const p=n.parentElement;if(!p||p.closest('svg,code,abbr,.fx,.ab,summary,[data-raw]'))continue;
    const re=TOK(),d=n.data;if(!re.test(d))continue;re.lastIndex=0;
    const scope=p.closest('.s,.qa,.pts li,ul.sh')||root,ch=p.closest('[data-ch]')?.dataset.ch;if(!seen.has(scope))seen.set(scope,new Set());const S=seen.get(scope);
    const plain=p.closest('button,a,h1,h2,h3,th,figure'),f=D.createDocumentFragment();let i=0,m;
    while(m=re.exec(d)){const k=keyOf(m,ch),a=D.createElement('abbr');f.append(d.slice(i,m.index),a);i=re.lastIndex;a.textContent=m[1];a.dataset.k=k;if(!plain)a.tabIndex=0;
      if(!plain&&!S.has(k)){S.add(k);const near=p.closest('p,li,td,div').textContent.toLowerCase().includes(abOf(k)[0].toLowerCase());
        const s=D.createElement('span');s.className='fx';
        if(!(near&&!L)){s.innerHTML=near?` (${abOf(k)[1]})`:L?` (<bdi>${abOf(k)[0]}</bdi>، ${abOf(k)[1]})`:` (${abOf(k)[0]})`;f.append(s)}}}
    f.append(d.slice(i));n.replaceWith(f)}
}
const abList=(str,ch)=>{const re=TOK(),s=new Set();let m;while(m=re.exec(str))s.add(keyOf(m,ch));return[...s]};

// ---------- figures ----------
const flow=a=>'<div class="flow">'+a.map(([c,s])=>`<div class="${c}"><span>${s}</span></div>`).join('<i>→</i>')+'</div>';
const FIG={
cia:()=>`<svg class="tri" viewBox="0 0 360 250" role="img"><path d="M180 45 300 205H60z"/><text x="180" y="20">Confidentiality</text><text class="m" x="180" y="37">${t('no disclosure','لا كشف')}</text><text x="70" y="226">Integrity</text><text class="m" x="70" y="243">${t('no improper change','لا تغيير غير مصرح')}</text><text x="290" y="226">Availability</text><text class="m" x="290" y="243">${t('no denial of access','لا منع من الوصول')}</text><text x="180" y="155">${t('Information','المعلومات')}</text></svg>`,
pdca:()=>flow([['','<b>Plan</b>'+t('policy, assess risk','السياسة وتقييم المخاطر')],['','<b>Do</b>'+t('implement controls','تطبيق الضوابط')],['','<b>Check</b>'+t('monitor and review','المراقبة والمراجعة')],['','<b>Act</b>'+t('correct and improve','التصحيح والتحسين')]])+`<figcaption>${t('After Act, the cycle starts again with Plan.','بعد Act تبدأ الدورة من جديد بـ Plan.')}</figcaption>`,
matrix:()=>`<table class="mx"><tr><th></th>${[1,2,3,4,5].map(c=>`<th>${c}</th>`).join('')}</tr>${[5,4,3,2,1].map(l=>`<tr><th>${l}</th>${[1,2,3,4,5].map(c=>`<td style="background:color-mix(in oklab,var(--nob) ${l*c*4}%,var(--okb))">${l*c}</td>`).join('')}</tr>`).join('')}</table><figcaption>${t('Rows: likelihood. Columns: consequence. Each cell is likelihood × consequence; the redder the cell, the higher the risk.','الصفوف: الاحتمال. الأعمدة: العاقبة. كل خلية = الاحتمال × العاقبة، وكلما زاد الاحمرار زاد الخطر.')}</figcaption>`,
unix:()=>`<div class="ux"><div><b>-</b>${t('type','النوع')}</div><div><b>rwx</b>${t('owner','المالك')}</div><div><b>r-x</b>${t('group','المجموعة')}</div><div><b>---</b>${t('others','الآخرون')}</div></div><figcaption>${t('Owner: read, write, execute. Group: read and execute. Others: nothing.','المالك: قراءة وكتابة وتنفيذ. المجموعة: قراءة وتنفيذ. الآخرون: لا شيء.')}</figcaption>`,
keys:()=>`<strong>${t('Confidentiality','السرية')}</strong>`+flow([['',t('Message','الرسالة')],['k',t("encrypt with the receiver's <b>public</b> key",'تشفير بـ <b>public key</b> حق المستقبل')],['',t('Ciphertext','النص المشفر')],['w',t("decrypt with the receiver's <b>private</b> key",'فك بـ <b>private key</b> حق المستقبل')]])+`<strong>${t('Digital signature','التوقيع الرقمي')}</strong>`+flow([['',t('Hash of the message','hash الرسالة')],['w',t("sign with the sender's <b>private</b> key",'توقيع بـ <b>private key</b> حق المرسل')],['',t('Signature','التوقيع')],['k',t("verify with the sender's <b>public</b> key",'تحقق بـ <b>public key</b> حق المرسل')]]),
netw:()=>flow([['w','<b>'+t('Internet','الإنترنت')+'</b><br>'+t('untrusted','غير موثوق')],['k','<b>'+t('External firewall','جدار ناري خارجي')+'</b>'],['','<b>DMZ</b>'+t('web, email, DNS servers','سيرفرات الويب والبريد و DNS')],['k','<b>'+t('Internal firewall','جدار ناري داخلي')+'</b>'],['','<b>'+t('Internal network','الشبكة الداخلية')+'</b>'+t('IDS or IPS watches it','يراقبها IDS أو IPS')]])
};
const NOTE={r:['Remember','تذكر'],c:['Common mistake','خطأ شائع'],k:['Key idea','فكرة أساسية'],s:['Added from the slides','إضافة من السلايدات'],d:['Difference to know','اختلاف يجب معرفته']};
function block(b){const[k]=b;
  if(k==='p')return`<p>${md(x(b[1]))}</p>`;
  if(k==='ul')return`<ul>${b[1].map(i=>`<li>${md(x(i))}</li>`).join('')}</ul>`;
  if(k==='ol')return`<ol>${x(b[1]).map(i=>`<li>${md(i)}</li>`).join('')}</ol>`;
  if(k==='n')return`<div class="note ${b[1]}"><strong>${x(NOTE[b[1]])}</strong>${md(x(b[2]))}</div>`;
  if(k==='fig')return`<figure class="fig">${FIG[b[1]]()}</figure>`;
  const h=x(b[1]);return`<table class="t${h.length>2?' st':''}"><thead><tr>${h.map(c=>`<th>${md(c)}</th>`).join('')}</tr></thead><tbody>${b[2].map(r=>`<tr>${x(r).map((c,i)=>`<td data-l="${h[i].replace(/\*|"/g,'')}">${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`}

// ---------- pages ----------
const chHead=(n,extra='')=>`<h2><i>${n}</i> ${x(CH[n-1])}${extra}</h2>`;
const secs=n=>FULL[n].map(s=>`<section class="s"><h3>${md(x(s.t))} <span class="no">${s.n==='S'?'':t('handout ','هاند أوت ')+s.n}</span></h3>${s.b.map(block).join('')}</section>`).join('');
const tag=s=>`<span class="tag ${s==='h'?'h':s==='k'||s==='sl'?'':'p'}">${x(SRC[s])}</span>`;
const pick=c=>c==='all'?CH.map((_,i)=>i+1):[+c];
const PAGE={
home:()=>`<h1>${t('NET363 final revision','مراجعة فاينل NET363')}</h1><p class="lead">${t('Everything for the night before the exam, in the order of the syllabus. Switch between English and Arabic at any time: both say the same thing.','كل ما تحتاجه ليلة الاختبار بترتيب المنهج. بدّل بين الإنجليزي والعربي في أي وقت: المحتوى نفسه في اللغتين.')}</p>
<div class="pick"><a href="#focus/all"><b>${x(VIEW.focus)}</b><span>${t('What came in past exams and what the handout stresses. Start here if time is short.','ما جاء في الاختبارات السابقة وما ركز عليه الهاند أوت. ابدأ من هنا إذا وقتك قليل.')}</span></a><a href="#short/all"><b>${x(VIEW.short)}</b><span>${t('The handout in a few lines per chapter.','الهاند أوت في أسطر قليلة لكل شابتر.')}</span></a><a href="#full/1"><b>${x(VIEW.full)}</b><span>${t('The whole handout, rearranged by chapter.','الهاند أوت كاملا مرتبا حسب الشباتر.')}</span></a><a href="#q/1"><b>${x(VIEW.q)}</b><span>${t(`${nQ()} questions from the handout, past exams and the ends of the chapters. Each shows if you were right, the correct answer and why.`,`${nQ()} سؤالا من الهاند أوت والاختبارات السابقة ونهاية الشباتر. كل سؤال يبين هل جوابك صحيح، والجواب الصحيح، والسبب.`)}</span></a><a href="#list/all"><b>${x(VIEW.list)}</b><span>${t(`${QS.length-nQ()} questions that ask you to list something, with numbered answers. Those that came in past exams come first.`,`${QS.length-nQ()} سؤالا تطلب منك أن تعدد أشياء، بأجوبة مرقمة. وما جاء في الاختبارات السابقة يظهر أولا.`)}</span></a><a href="#tables"><b>${t('Comparison tables','جداول المقارنة')}</b><span>${t('15 confusing pairs, key facts, glossary and a self-check list.','15 زوجا يُخلط بينها، وأهم الحقائق، والمصطلحات، وقائمة فحص ذاتي.')}</span></a></div>
<h2>${t('By chapter','حسب الشابتر')}</h2><table class="chs">${CH.map((c,i)=>{const n=i+1,cnt=l=>{const q=QS.filter(y=>y.c===n&&(y.s==='l')===l);return`<bdi>${q.filter(y=>A[y.id]!==undefined).length}/${q.length}</bdi>`};return`<tr><td>${n}</td><td>${x(c)}</td><td class="gd"><span class="go"><a href="#focus/${n}">${x(VIEW.focus)}</a><a href="#short/${n}">${x(VIEW.short)}</a><a href="#full/${n}">${t('Full','كامل')}</a><a href="#q/${n}">${x(VIEW.q)} ${cnt(false)}</a><a href="#list/${n}">${x(VIEW.list)} ${cnt(true)}</a></span></td></tr>`}).join('')}</table>
<p class="lead" style="margin-top:22px">${t('An unofficial study aid made from the course review handout, the slides and past exams. Which topics will come is an estimate, not a promise.','ملف مذاكرة غير رسمي مبني على هاند أوت المراجعة والسلايدات والاختبارات السابقة. توقع ما سيأتي تقدير وليس وعدا.')}</p>`,
focus:c=>`<h1>${t('Key points to focus on','أهم النقاط للتركيز')}</h1><p class="lead">${t('The labels show where each point came from. More past-exam labels means it was repeated more.','الوسوم توضح مصدر كل نقطة. وكلما زادت وسوم الاختبارات السابقة فالنقطة تكررت أكثر.')}</p>`+pick(c).map(n=>`<div class="ch" data-ch="${n}">${chHead(n)}<ul class="pts">${FOCUS[n].map(f=>`<li><div class="tags">${f[0].map(tag).join('')}</div>${md(f[1+L])}</li>`).join('')}</ul></div>`).join(''),
short:c=>`<h1>${t('Short handout','ملخص الهاند أوت')}</h1>`+pick(c).map(n=>`<div class="ch" data-ch="${n}" style="margin-top:18px">${chHead(n)}<ul class="sh">${SHORT[n].map(f=>`<li>${md(x(f))}</li>`).join('')}</ul></div>`).join(''),
full:c=>{const n=+c||1;return`<div class="ch" data-ch="${n}"><h1>${n}. ${x(CH[n-1])}</h1><p class="lead">${t('Full handout. The small numbers are the section numbers in the original file.','الهاند أوت كاملا. الأرقام الصغيرة هي أرقام الأقسام في الملف الأصلي.')}</p>${secs(n)}</div><div class="nx">${n>1?`<a href="#full/${n-1}">${t('Chapter','شابتر')} ${n-1}</a>`:'<span></span>'}<a href="#q/${n}">${t('Questions on this chapter','أسئلة هذا الشابتر')}</a>${n<11?`<a href="#full/${n+1}">${t('Chapter','شابتر')} ${n+1}</a>`:'<span></span>'}</div>`},
tables:()=>`<h1>${t('Comparison tables','جداول المقارنة')}</h1><p class="lead">${t('Part 9 of the handout: pairs, key facts, glossary and self-check.','الجزء التاسع من الهاند أوت: المقارنات والحقائق والمصطلحات والفحص الذاتي.')}</p>${secs(12)}`,
q:c=>{const all=pool(c,true),b=(k,v,l,n)=>`<button data-f="${k}" data-v="${v}" class="${F[k]===v?'on':''}" aria-pressed="${F[k]===v}">${l}${n===undefined?'':` <bdi>${n}</bdi>`}</button>`,ct=s=>all.filter(q=>!s||q.s===s).length;
 return`<h1>${c==='all'?t('Questions: all chapters','الأسئلة: كل الشباتر'):`${t('Questions','أسئلة')} ${c}. ${x(CH[c-1])}`}</h1><div class="flt">${b('s','',t('All','الكل'),ct())}${b('s','h',t('Handout','الهاند أوت'),ct('h'))}${b('s','p',t('Past exams','اختبارات سابقة'),ct('p'))}${b('s','k',t('End of chapter','نهاية الشابتر'),ct('k'))}</div><div class="flt">${b('w','',t('Every question','كل الأسئلة'))}${b('w','new',t('Not answered','لم تُجب'))}${b('w','bad',t('My mistakes','أخطائي'))}</div><p><a href="#list/${c}">${t('List questions are in their own section','أسئلة عدّد لها قسم خاص')} (<bdi>${QS.filter(q=>q.s==='l'&&(c==='all'||q.c===+c)).length}</bdi>)</a></p><div class="score" id="score" aria-live="polite"></div><div id="qs"></div>`},
list:c=>{const all=pool(c,true),b=(k,v,l,n)=>`<button data-f="${k}" data-v="${v}" class="${(F[k]||'')===v?'on':''}" aria-pressed="${(F[k]||'')===v}">${l}${n===undefined?'':` <bdi>${n}</bdi>`}</button>`,np=all.filter(past).length;
 return`<h1>${c==='all'?t('List questions: all chapters','أسئلة عدّد: كل الشباتر'):`${t('List questions','أسئلة عدّد')} ${c}. ${x(CH[c-1])}`}</h1><p class="lead">${t('Say or write the answer first, then show it and mark yourself. The exam may ask for only two or three of the items.','قل الجواب أو اكتبه أولا، ثم أظهره وقيّم نفسك. وقد يطلب الاختبار اثنين أو ثلاثة فقط من العناصر.')}</p><div class="flt">${b('l','',t('All','الكل'),all.length)}${b('l','p',t('Came in past exams and collections','جاءت في الاختبارات والتجميعات'),np)}${b('l','n',t('From the handout and slides','من الهاند أوت والسلايدات'),all.length-np)}</div><div class="flt">${b('o',F.o?'':'1',F.o?t('Hide all answers','أخف كل الأجوبة'):t('Show all answers','أظهر كل الأجوبة'))}${b('w','',t('Every question','كل الأسئلة'))}${b('w','new',t('Not answered','لم تُجب'))}${b('w','bad',t('My mistakes','أخطائي'))}</div><div class="score" id="score" aria-live="polite"></div><div id="qs"></div>`}
};
function nQ(){return QS.filter(q=>q.s!=='l').length}
function past(q){return q.src.some(s=>s!=='h'&&s!=='sl')}
const isRight=q=>{const a=A[q.id];return a===undefined?null:q.o?a===0:q.tf!==undefined?a===q.tf:a===1};
const ORD={h:0,p:1,k:2,l:3};
const pool=(c,raw)=>QS.filter(q=>(q.s==='l')===(view==='list')&&(c==='all'||q.c===+c)).filter(q=>raw||((view==='list'?!F.l||past(q)===(F.l==='p'):!F.s||q.s===F.s)&&(!F.w||(F.w==='new'?isRight(q)===null:isRight(q)===false)))).sort((a,b)=>a.c-b.c||ORD[a.s]-ORD[b.s]||(a.s==='l'?past(b)-past(a):0)||(a.old||0)-(b.old||0));
const hash=s=>{let h=7;for(const c of s)h=(h*31+c.charCodeAt(0))>>>0;return h};
const order=q=>q.o.map((_,i)=>[q.o[i][0].match(/^(All|None) of these/)?9e9:hash(q.id+'#'+i+q.o[i][0])%9973,i]).sort((a,b)=>a[0]-b[0]).map(y=>y[1]);
// spelling out the abbreviation in these questions would give the answer away
const RAW=['p116','n41','l1_5'];
function qHTML(q,n){const a=A[q.id],done=a!==undefined,ok=isRight(q),open=q.open||(q.list&&F.o);let body='',res='';
  const mark=(i,good)=>!done?'':good?'<em>✓</em>':i===a?'<em>✗</em>':'',cls=(i,good)=>!done?'':good?'good':i===a?'bad':'';
  if(q.o)body=`<div class="opts">${order(q).map(i=>`<button data-a="${i}" class="${cls(i,i===0)}" ${done?'disabled':''}>${mark(i,i===0)}${md(x(q.o[i]))}</button>`).join('')}</div>`;
  else if(q.tf!==undefined)body=`<div class="opts" style="grid-template-columns:1fr 1fr">${[true,false].map(v=>`<button data-a="${v}" class="${cls(v,v===q.tf)}" ${done?'disabled':''}>${mark(v,v===q.tf)}${v?t('True','صح'):t('False','خطأ')}</button>`).join('')}</div>`;
  else body=open||done?'':`<button class="btn" data-open>${q.list?t('Show the answer','أظهر الجواب'):t('Show the model answer','أظهر الجواب النموذجي')}</button>`;
  const right=q.o?x(q.o[0]):q.tf!==undefined?(q.tf?t('True','صح'):t('False','خطأ')):'';
  if((q.a||q.list)&&(open||done))res=`<div class="res ${done?(ok?'y':'n'):'m'}">${done?`<p class="v">${ok?t('You marked it: correct','قيّمت نفسك: صحيح'):t('You marked it: wrong','قيّمت نفسك: خطأ')}</p>`:''}<p><b>${t('Correct answer:','الجواب الصحيح:')}</b> ${q.list?`</p><ol>${q.list.map(i=>`<li>${md(x(i))}</li>`).join('')}</ol>`:md(x(q.a))+'</p>'}${q.w?`<p>${md(x(q.w))}</p>`:''}</div>${done?'':`<div class="row"><button class="btn" data-a="1">${t('I got it right','جوابي صحيح')}</button><button class="btn" data-a="0">${t('I got it wrong','جوابي خطأ')}</button></div>`}`;
  else if(done)res=`<div class="res ${ok?'y':'n'}"><p class="v">${ok?t('Correct','إجابة صحيحة'):t('Wrong','إجابة خاطئة')}</p><p><b>${t('Correct answer:','الجواب الصحيح:')}</b> ${md(right)}</p><p>${md(x(q.w))}</p></div>`;
  const ab=RAW.includes(q.id)&&!done&&!open?[]:abList([q.q[L],...(q.o||[]).map(o=>o[L]),...(done||open?(q.list||[]).map(o=>o[L]):[])].join(' '),q.c);
  return`<article class="qa" id="${q.id}" data-ch="${q.c}"><div class="tags"><span class="tag">${n}</span>${(q.src||[q.s]).map(tag).join('')}${q.old?`<span class="tag h">${t('Not in the current slides','ليس في السلايدات الحالية')}</span>`:''}</div><p class="qq" ${RAW.includes(q.id)?'data-raw':''}>${md(x(q.q)).replace(/([A-Z]+)@\d+/g,'$1@'+q.c)}</p>${body}${res}${done?`<div class="row"><button class="btn" data-again>${t('Try again','أعد المحاولة')}</button></div>`:''}${ab.length?`<details class="ab" ${done?'open':''}><summary>${t('Abbreviations in this question','اختصارات هذا السؤال')}</summary>${ab.map(k=>`<div><bdi><b>${k.split('@')[0]}</b></bdi> = ${abTxt(k)}</div>`).join('')}</details>`:''}</article>`}
let view='home',arg='all',cur=[];
function score(){const p=pool(arg,true),r=p.filter(q=>isRight(q)===true).length,w=p.filter(q=>isRight(q)===false).length;$('#score').innerHTML=`<span>${t('Answered','أجبت')} <bdi>${r+w}/${p.length}</bdi></span><span class="g">${t('Correct','صحيح')} ${r}</span><span class="r">${t('Wrong','خطأ')} ${w}</span>${r+w?`<button class="btn" data-reset>${t('Start this list again','ابدأ هذه القائمة من جديد')}</button>`:''}`}
function listQ(keep){if(!keep)cur=pool(arg);const el=$('#qs');el.innerHTML=(cur.length?cur.slice(0,shown).map((q,i)=>qHTML(q,i+1)).join(''):`<p class="lead">${F.w==='bad'?t('No mistakes here.','لا توجد أخطاء هنا.'):t('No questions left with this filter.','لا توجد أسئلة متبقية بهذا الفلتر.')}</p>`)+(cur.length>shown?`<button class="btn" data-more>${t('Show more questions','أظهر أسئلة أكثر')} <bdi>${cur.length-shown}</bdi></button>`:'');dress(el);score()}
function render(keep){
  D.documentElement.lang=L?'ar':'en';D.documentElement.dir=L?'rtl':'ltr';
  $('#nav').innerHTML=Object.entries(VIEW).map(([k,v])=>`<a href="#${k}${k==='tables'?'':'/'+(arg==='all'&&(k==='full')?1:view==='home'||view==='tables'?(k==='focus'||k==='short'||k==='list'?'all':1):arg)}" class="${k===view?'on':''}" ${k===view?'aria-current="page"':''}>${x(v)}</a>`).join('');
  $('#strip').innerHTML=['home','tables'].includes(view)?'':(view==='full'?[]:['all']).concat(CH.map((_,i)=>i+1)).map(c=>`<a href="#${view}/${c}" class="${String(c)===String(arg)?'on':''}" ${c==='all'?'':`title="${x(CH[c-1])}" aria-label="${t('Chapter','شابتر')} ${c}: ${x(CH[c-1])}"`}>${c==='all'?t('All','الكل'):c}</a>`).join('');
  $('#bLang').textContent=L?'English':'عربي';$('#bLang').lang=L?'en':'ar';
  const dark=D.documentElement.dataset.theme?D.documentElement.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;$('#bTheme').textContent=dark?t('Light','فاتح'):t('Dark','داكن');
  $('#main').innerHTML=PAGE[view](arg);if(view==='q'||view==='list')listQ(keep);dress($('#main'));
  for(const s of['#strip','#nav']){const on=$(s+' .on');if(on){const b=$(s);b.scrollLeft+=on.getBoundingClientRect().left-b.getBoundingClientRect().left-b.clientWidth/2+on.offsetWidth/2}}
}
function route(){const[v,a]=location.hash.slice(1).split('/');view=PAGE[v]?v:'home';arg=/^([1-9]|1[01])$/.test(a)?a:view==='full'?'1':'all';shown=30;QS.forEach(q=>delete q.open);render();scrollTo(0,0)}
const mark=()=>[...$('#main').querySelectorAll('h1,h2,h3,p,li,tr,.qa,figure,.note')];
D.addEventListener('click',e=>{const b=e.target.closest('button'),ab=e.target.closest('abbr');
  if(ab&&!b&&!e.target.closest('a')){const tip=$('#tip');tip.textContent=ab.textContent+' = '+abTxt(ab.dataset.k);tip.hidden=false;clearTimeout(busy);busy=setTimeout(()=>tip.hidden=true,5000);return}
  $('#tip').hidden=true;if(!b)return;
  if(b.id==='bLang'){const m=mark(),i=m.findIndex(n=>n.getBoundingClientRect().bottom>170),y=i<0?0:m[i].getBoundingClientRect().top;L=1-L;store.set('lang',L?'ar':'en');render(true);const k=mark()[i];if(scrollY>0||i>0)k&&scrollBy(0,k.getBoundingClientRect().top-y);return}
  if(b.id==='bTheme'){const r=D.documentElement,dark=r.dataset.theme?r.dataset.theme==='dark':matchMedia('(prefers-color-scheme:dark)').matches;r.dataset.theme=dark?'light':'dark';store.set('theme',r.dataset.theme);b.textContent=dark?t('Dark','داكن'):t('Light','فاتح');return}
  const s=b.dataset;if(s.f){F[s.f]=s.v;store.set('flt',F);shown=30;render();return}
  if('more'in s){shown+=30;listQ(true);return}
  if('reset'in s){pool(arg,true).forEach(q=>{delete A[q.id];delete q.open});store.set('ans',A);listQ();return}
  const box=b.closest('.qa');if(!box)return;const q=QS.find(y=>y.id===box.id);
  if('open'in s)q.open=1;else if('again'in s){delete A[q.id];delete q.open}else if(s.a!==undefined)A[q.id]=q.tf!==undefined?s.a==='true':+s.a;
  store.set('ans',A);const h=D.createElement('div');h.innerHTML=qHTML(q,cur.indexOf(q)+1);box.replaceWith(h.firstChild);const nb=D.getElementById(q.id);dress(nb);nb.querySelector('[data-again],[data-a]')?.focus({preventScroll:true});score()});
D.addEventListener('keydown',e=>{if(e.target.tagName==='ABBR'&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.target.click()}});
addEventListener('hashchange',route);route();
