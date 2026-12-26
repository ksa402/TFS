// Interactive pieces used inside the lessons.
const wt=(i,a)=>`<p class="wt">${ic(i)}<span>${md(t(...a))}</span></p>`;
const seg=(xs,on,k)=>`<div class="seg">${xs.map((x,i)=>`<button type="button" data-${k}="${i}" class="${(Array.isArray(on)?on.includes(i):on===i)?'on':''}" aria-pressed="${Array.isArray(on)?on.includes(i):on===i}"><bdi dir="${dirOf(Array.isArray(x)?t(...x):x)}">${md(Array.isArray(x)?t(...x):x)}</bdi></button>`).join('')}</div>`;
const put=(el,s)=>{el.innerHTML=s;dress(el)};
const onseg=(el,k,f)=>el.addEventListener('click',e=>{const b=e.target.closest(`[data-${k}]`);if(b&&el.contains(b))f(+b.dataset[k],b)});

// the verdict line under an answered item
const verdict=(good,extra)=>`<strong class="vd ${good?'ok':'no'}">${good?t('✓ جوابك صحيح','✓ Correct'):t('✗ جوابك غلط','✗ Wrong')}${extra||''}</strong>`;
// classify each item into the right bucket
W.sorter=(el,c)=>{
  let ok=0,first=new Set();
  put(el,wt('list',c.ti)+`<p>${t('اختر التصنيف الصحيح لكل عنصر:','Pick the right category for each item:')}</p>`+c.items.map(([a],i)=>`<div class="row" data-r="${i}"><span><bdi dir="${dirOf(t(...a))}">${md(t(...a))}</bdi></span><div class="seg">${c.b.map((b,j)=>`<button type="button" data-v="${j}"><bdi dir="${dirOf(t(...b))}">${md(t(...b))}</bdi></button>`).join('')}</div></div>`).join('')+`<div class="out" aria-live="polite"></div>`);
  const out=el.querySelector('.out');const say=()=>out.textContent=t(`الصحيح من أول محاولة: ${ok} من ${c.items.length}`,`Right on the first try: ${ok} of ${c.items.length}`);say();
  onseg(el,'v',(v,b)=>{const r=b.closest('.row'),i=+r.dataset.r,it=c.items[i];if(r.dataset.ans)return;
    let y=r.querySelector('.why');if(!y){y=document.createElement('div');y.className='why';y.setAttribute('aria-live','polite');r.append(y)}
    if(v===it[1]){b.classList.add('ok');r.dataset.ans=1;if(!first.has(i))ok++;first.add(i);y.innerHTML=verdict(true)+(it[2]?' '+md(t(...it[2])):'');dress(y);say()}
    else{b.classList.add('no');first.add(i);y.innerHTML=verdict(false,t('، جرب مرة ثانية',', try again'))}});
};
W.tabs=(el,c)=>{let i=0;const d=()=>{put(el,wt(c.i||'eye',c.ti)+seg(c.tabs.map(x=>x[0]),i,'t')+`<div>${c.tabs[i][1]()}</div>`)};d();onseg(el,'t',v=>{i=v;d();el.querySelectorAll('[data-t]')[i].focus()})};
W.steps=(el,c)=>{let i=0;const n=c.steps.length;const d=()=>put(el,wt(c.i||'layers',c.ti)+seg(c.steps.map(x=>x[0]),i,'t')+`<div>${c.steps[i][1]()}</div><div class="stp"><button type="button" class="btn" data-go="-1" ${i?'':'disabled'}>${t('السابق','Back')}</button><span dir="ltr">${i+1} / ${n}</span><button type="button" class="btn p" data-go="1" ${i<n-1?'':'disabled'}>${t('التالي','Next')}</button></div>`);d();
  onseg(el,'t',v=>{i=v;d()});onseg(el,'go',v=>{i+=v;d()})};

// the slides' own knowledge check: {qs:[[qAr,qEn,options,correct index,whyAr,whyEn]]}
W.kc=(el,c)=>{let ok=0,n=0;put(el,wt('quiz',['أسئلة السلايدات نفسها','The slides\' own questions'])+c.qs.map((q,i)=>`<div class="kq" data-q="${i}"><p><b>${i+1}. ${md(t(q[0],q[1]))}</b></p><div class="seg">${q[2].map((o,j)=>`<button type="button" data-v="${j}"><bdi dir="${dirOf(L(o))}">${'ABCD'[j]}. ${md(L(o))}</bdi></button>`).join('')}</div></div>`).join('')+'<div class="out" aria-live="polite"></div>');
  const out=el.querySelector('.out'),say=()=>out.textContent=t(`الصحيح: ${ok} من ${c.qs.length}`,`Correct: ${ok} of ${c.qs.length}`);say();
  onseg(el,'v',(v,b)=>{const k=b.closest('.kq'),q=c.qs[k.dataset.q];if(k.dataset.ans)return;k.dataset.ans=1;n++;if(v===q[3])ok++;else b.classList.add('no');
    k.querySelectorAll('[data-v]')[q[3]].classList.add('ok');const y=document.createElement('div');y.className='why';y.innerHTML=verdict(v===q[3],v===q[3]?'':t('، الصحيح: ',', the answer is ')+'ABCD'[q[3]])+' '+md(t(q[4],q[5]));k.append(y);dress(y);say()})};
