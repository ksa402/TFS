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

// update / insert / delete anomalies on a redundant table
W.anomaly=el=>{
  const base=()=>[['Alfred A. Ramas','Leah F. Hahn','615-882-1244'],['Leona K. Dunne','Alex B. Alby','713-228-1249'],['Kathy W. Smith','Leah F. Hahn','615-882-1244'],['Paul F. Olowski','Leah F. Hahn','615-882-1244'],['Amy B. O\'Brian','John T. Okon','615-123-5589']];
  const T={
   0:['الجدول الأصلي: بيانات الوكيل (الاسم والجوال) مكررة مع كل عميل. جرّب العمليات فوق.','The original table: agent name and phone repeat with every customer. Try the operations above.',base],
   1:['**شذوذ التحديث (Update anomaly):** غيّرنا جوال الوكيلة Leah في صف واحد فقط. صار لها رقمين مختلفين، وما نعرف أيهم الصحيح. هذا هو عدم الاتساق (Data inconsistency).','**Update anomaly:** we changed Leah\'s phone in one row only. She now has two different numbers and nobody knows which is right. That is data inconsistency.',()=>{const b=base();b[0][2]='+615-999-0000';b[2][2]='!615-882-1244';b[3][2]='!615-882-1244';return b}],
   2:['**شذوذ الإضافة (Insertion anomaly):** وظّفنا وكيل جديد وما عنده عملاء بعد. ما نقدر نضيفه إلا إذا اخترعنا عميل وهمي.','**Insertion anomaly:** we hired a new agent with no customers yet. We cannot add them without inventing a dummy customer.',()=>[...base(),['!???','+Sara Ali','+615-555-0100']]],
   3:['**شذوذ الحذف (Deletion anomaly):** حذفنا العميلة Amy، وكانت العميلة الوحيدة للوكيل John T. Okon. ضاعت بيانات الوكيل كلها معها بدون قصد.','**Deletion anomaly:** we deleted customer Amy, the only customer of agent John T. Okon. All of the agent\'s data vanished with her.',()=>{const b=base();b[4]=b[4].map(x=>'!<s>'+x+'</s>');return b}]};
  let i=0;const d=()=>put(el,wt('warn',['جرّب بنفسك: كيف يسبب التكرار المشاكل','Try it: how redundancy causes trouble'])+seg([['الأصل','Original'],['حدّث جوال','Update a phone'],['أضف وكيل','Insert an agent'],['احذف عميل','Delete a customer']],i,'t')+tbl('CUSTOMER',['C_NAME','A_NAME','A_PHONE'],T[i][2]())+`<div class="out">${md(t(T[i][0],T[i][1]))}</div>`);
  d();onseg(el,'t',v=>{i=v;d()})};

// same relationship in three notations
W.notation=el=>{
  const R=[['PAINTER','paints','PAINTING','1','M','11','1N','1..1','1..*',['الرسّام يرسم لوحات كثيرة، وكل لوحة رسمها رسّام واحد.','A PAINTER can paint many PAINTINGs; each PAINTING is painted by one PAINTER.']],
   ['EMPLOYEE','learns','SKILL','M','N','1N','1N','1..*','1..*',['الموظف يتعلم مهارات كثيرة، وكل مهارة ممكن يتعلمها موظفين كثير.','An EMPLOYEE can learn many SKILLs; each SKILL can be learned by many EMPLOYEEs.']],
   ['EMPLOYEE','manages','STORE','1','1','11','11','1..1','1..1',['الموظف يدير متجر واحد، وكل متجر يديره موظف واحد.','An EMPLOYEE manages one STORE; each STORE is managed by one EMPLOYEE.']]];
  let i=0;const d=()=>{const r=R[i];put(el,wt('link',['نفس العلاقة بثلاث طرق رسم','One relationship, three notations'])+seg(['1:M','M:N','1:1'],i,'t')+`<p>${t(...r[9])}</p>`+
   `<h3>${t('ترميز Chen','Chen notation')}</h3>`+fig(chenRel(r[0],r[1],r[2],r[3],r[4]))+`<h3>${t('ترميز قدم الغراب Crow\'s Foot','Crow\'s Foot notation')}</h3>`+fig(rel(r[0],r[2],r[1],r[5],r[6]))+`<h3>${t('ترميز UML','UML notation')}</h3>`+fig(uml(r[0],r[1],r[2],r[7],r[8])))};
  d();onseg(el,'t',v=>{i=v;d()})};

// relational algebra lab
W.algebra=el=>{
  const P=[['123456','Flashlight','5.26'],['123457','Lamp','25.15'],['123458','Box Fan','10.99'],['213345','9v battery','1.92'],['254467','100W bulb','1.47'],['311452','Powerdrill','34.99']],PC=['P_CODE','P_DESCRIPT','PRICE'];
  const P2=[['345678','Microwave','160.00'],['345679','Dishwasher','500.00'],['123458','Box Fan','10.99']];
  const A=[['George','Jones'],['Jane','Smith'],['Peter','Robinson'],['Franklin','Johnson'],['Martin','Lopez']],B=[['Franklin','Lopez'],['William','Turner'],['Franklin','Johnson'],['Susan','Rogers']];
  const SC=['STU_FNAME','STU_LNAME'],EC=['EMP_FNAME','EMP_LNAME'],ST=[['23','W','5'],['24','K','9'],['25','Z','6']];
  const D=[['A','5'],['A','9'],['A','4'],['B','5'],['B','3'],['C','6'],['D','7'],['D','8'],['E','8']];
  const mk=(r,f,c='~')=>r.map((x,i)=>f(x,i)?x.map(v=>c+v):x);const has=(L,x)=>L.some(y=>y.join()===x.join());
  let op=0,sub=0;
  const O=[['SELECT',()=>{const F=[[['الكل','ALL'],()=>true],[['PRICE < 2.00','PRICE < 2.00'],x=>+x[2]<2],[['P_CODE = 311452','P_CODE = 311452'],x=>x[0]==='311452']],f=F[sub]||F[0];
      return seg(F.map(x=>x[0]),sub,'s')+tset(tbl('PRODUCT',PC,mk(P,f[1])),'→',tbl(t('الناتج','Result'),PC,P.filter(f[1])))+out('يختار **صفوف** تحقق شرط معين (فلترة أفقية). اسمه الثاني restriction، أي التقييد. عدد الأعمدة ما يتغير.','Picks **rows** that satisfy a condition (a horizontal filter). Also called restriction. The columns do not change.')}],
   ['PROJECT',()=>{const F=[[['PRICE'],[2]],[['P_DESCRIPT, PRICE'],[1,2]],[['P_CODE, PRICE'],[0,2]]],f=F[sub]||F[0];
      return seg(F.map(x=>x[0]),sub,'s')+tset(tbl('PRODUCT',PC,P.map(r=>r.map((v,i)=>f[1].includes(i)?'~'+v:v))),'→',tbl(t('الناتج','Result'),f[1].map(i=>PC[i]),P.map(r=>f[1].map(i=>r[i]))))+out('يختار **أعمدة** محددة (فلترة عمودية)، ويحذف الصفوف المكررة من الناتج تلقائيا.','Picks specific **columns** (a vertical filter). Duplicates are removed from the result automatically.')}],
   ['UNION',()=>tset(tbl('T1',PC,mk(P,x=>has(P2,x))),'∪',tbl('T2',PC,mk(P2,x=>has(P,x))),'→',tbl(t('الناتج','Result'),PC,[...P,...P2.filter(x=>!has(P,x))]))+out('يدمج صفوف الجدولين ويحذف المكرر. لاحظ Box Fan موجود في الاثنين لكنه ظهر مرة وحدة (6 + 3 − 1 = 8 صفوف). الشرط: الجدولين union-compatible، يعني نفس الأعمدة ونفس النطاقات.','Merges the rows of both tables and drops duplicates. Box Fan is in both but appears once (6 + 3 − 1 = 8 rows). Both tables must be union-compatible: same attributes and domains.')],
   ['INTERSECT',()=>tset(tbl('STUDENT',SC,mk(A,x=>has(B,x))),'∩',tbl('EMPLOYEE',EC,mk(B,x=>has(A,x))),'→',tbl(t('الناتج','Result'),SC,A.filter(x=>has(B,x))))+out('يرجّع فقط الصفوف **الموجودة في الجدولين معا**. هنا Franklin Johnson هو الوحيد المشترك بالاسم الأول والأخير. ولازم الجدولين متوافقين.','Returns only the rows **found in both tables**. Franklin Johnson is the only full match. The tables must be compatible.')],
   ['DIFFERENCE',()=>{const X=sub?B:A,Y=sub?A:B;return seg(['STUDENT − EMPLOYEE','EMPLOYEE − STUDENT'],sub>1?0:sub,'s')+tset(tbl(sub?'EMPLOYEE':'STUDENT',sub?EC:SC,mk(X,x=>has(Y,x),'!')),'−',tbl(sub?'STUDENT':'EMPLOYEE',sub?SC:EC,mk(Y,x=>has(X,x),'!')),'→',tbl(t('الناتج','Result'),sub?EC:SC,X.filter(x=>!has(Y,x))))+out('يرجّع الصفوف الموجودة في **الأول** وغير موجودة في الثاني. الترتيب مهم: اعكس الجدولين والناتج يتغير.','Returns rows that are in the **first** table but not in the second. Order matters: swap the tables and the result changes.')}],
   ['PRODUCT',()=>tset(tbl('PRODUCT',PC,P),'×',tbl('STORE',['STORE','AISLE','SHELF'],ST),'→',tbl(t('الناتج','Result')+' (6 × 3 = 18)',[...PC,'STORE','AISLE','SHELF'],P.flatMap(a=>ST.map(b=>[...a,...b]))))+out('الضرب الديكارتي (Cartesian product): كل صف من الأول مع كل صف من الثاني. 6 صفوف × 3 صفوف = 18 صف. يُستخدم كأساس لبناء الـ JOIN.','The Cartesian product: every row of the first paired with every row of the second. 6 × 3 = 18 rows. It is the base for building joins.')],
   ['DIVIDE',()=>tset(tbl('T1',['CODE','LOC'],D.map(r=>r[1]==='5'?r.map(v=>'~'+v):r)),'÷',tbl('T2',['CODE'],[['A'],['B']]),'→',tbl(t('الناتج','Result'),['LOC'],[['5']]))+out('يرجّع قيم `LOC` المرتبطة **بكل** قيم CODE في الجدول الثاني. الكود A مواقعه: 5، 9، 4. الكود B مواقعه: 5، 3. المشترك بين الاثنين فقط 5.','Returns the `LOC` values paired with **every** CODE in the second table. A has 5, 9, 4. B has 5, 3. Only 5 appears with both.')]];
  const out=(a,e)=>`<div class="out">${md(t(a,e))}</div>`;
  const d=()=>put(el,wt('gear',['مختبر الجبر العلائقي','Relational algebra lab'])+seg(O.map(o=>o[0]),op,'t')+O[op][1]());
  d();onseg(el,'t',v=>{op=v;sub=0;d()});onseg(el,'s',v=>{sub=v;d()})};

W.joins=el=>{
  let k=0;const N=['INNER JOIN','LEFT OUTER JOIN','RIGHT OUTER JOIN','FULL OUTER JOIN'];
  const venn=()=>{const on='var(--or)',of='var(--card)';return svg(300,150,`<defs><clipPath id="jc"><circle cx="112" cy="75" r="62"/></clipPath></defs><circle cx="112" cy="75" r="62" style="fill:${k===1||k===3?on:of};fill-opacity:.45"/><circle cx="188" cy="75" r="62" style="fill:${k>1?on:of};fill-opacity:.45"/><circle cx="188" cy="75" r="62" clip-path="url(#jc)" style="fill:${on};fill-opacity:.8"/><circle cx="112" cy="75" r="62" style="fill:none;stroke:var(--teal);stroke-width:2"/><circle cx="188" cy="75" r="62" style="fill:none;stroke:var(--teal);stroke-width:2"/>`+tx(82,79,'STUDENT')+tx(220,79,'MAJOR'))};
  const X=[['يرجّع فقط الصفوف اللي لها تطابق في **الجدولين**. اختفت Carol (ما عندها تخصص) واختفت Physics (ما فيها طلاب).','Only rows with a match in **both** tables. Carol (no major) and Physics (no students) are gone.'],
   ['كل صفوف الجدول **الأيسر** (STUDENT) حتى لو ما لها تطابق. Carol ظهرت ومكان التخصص NULL.','All rows of the **left** table (STUDENT), matched or not. Carol appears with NULL for the major.'],
   ['كل صفوف الجدول **الأيمن** (MAJOR) حتى لو ما لها تطابق. Physics ظهرت ومكان الاسم NULL.','All rows of the **right** table (MAJOR), matched or not. Physics appears with NULL for the name.'],
   ['كل صفوف **الجدولين**. اللي ما له تطابق يتعبى مكانه NULL.','All rows of **both** tables. Anything unmatched is filled with NULL.']];
  const d=()=>{const L=k===1||k===3,R=k>1;put(el,wt('link',['مختبر الـ JOIN: بدّل النوع وشوف الناتج','JOIN lab: switch the type and watch the result'])+seg(N,k,'t')+
    tset(tbl('STUDENT',['*StudentID','Name','#MajorID'],[['1','+Alice','+101'],['2','+Bob','+102'],['3',(L?'~':'!')+'Carol',(L?'~':'!')+'NULL']]),tbl('MAJOR',['*MajorID','MajorName'],[['+101','+Computer Science'],['+102','+Mathematics'],[(R?'~':'!')+'103',(R?'~':'!')+'Physics']]),`<div>${venn()}</div>`)+
    tbl(N[k],['Name','MajorName'],[['Alice','Computer Science'],['Bob','Mathematics'],...(L?[['Carol','NULL']]:[]),...(R?[['NULL','Physics']]:[])])+`<div class="out">${md(t(...X[k]))}</div>`)};
  d();onseg(el,'t',v=>{k=v;d()})};

// choose a set of attributes: superkey? candidate key?
W.keycheck=el=>{
  const C=['StudentID','Email','Name','Major'],R=[['1001','ali@college.edu','Ali','Computer Science'],['1002','sara@college.edu','Sara','Math'],['1003','ali@domain.com','Ali','Physics']],ID=[0,1];let s=[0];
  const d=()=>{const sup=s.some(i=>ID.includes(i)),min=sup&&s.length===1;const nm='{'+s.map(i=>C[i]).join(', ')+'}';
    const m=!s.length?['اختر عمود واحد على الأقل.','Pick at least one column.']:min?[`\`${nm}\` هو **superkey** وهو أيضا **candidate key**: يميّز كل صف، وما فيه أي عمود زائد (minimal).`,`\`${nm}\` is a **superkey** and also a **candidate key**: it identifies every row and nothing in it is extra (minimal).`]:
     sup?[`\`${nm}\` هو **superkey** لكنه **مو candidate key**: يميّز الصفوف، لكن فيه أعمدة زائدة تقدر تشيلها ويبقى مميِّز (not minimal).`,`\`${nm}\` is a **superkey** but **not a candidate key**: it identifies rows, yet at least one column could be removed (not minimal).`]:
     s.includes(3)?[`\`${nm}\` ما نعتبره مفتاح. الصدفة خلّت القيم مختلفة في 3 صفوف، لكن بكرة يسجل طالبين بنفس التخصص${s.includes(2)?' ونفس الاسم':''}. المفتاح لازم يضمن التميّز دائما.`,`\`${nm}\` is not a key. The values happen to differ in these 3 rows, but tomorrow two students can share a major${s.includes(2)?' and a name':''}. A key must guarantee uniqueness always.`]:
     [`\`${nm}\` **مو مفتاح**: الاسم Ali تكرر في صفين (1001 و 1003)، فما يقدر يميّز الصف.`,`\`${nm}\` is **not a key**: the name Ali appears in two rows (1001 and 1003).`];
    put(el,wt('key',['جرّب: هل هذي المجموعة مفتاح؟','Try it: is this set of columns a key?'])+seg(C,s,'t')+tbl('STUDENT',C,R.map(r=>r.map((v,i)=>s.includes(i)?(sup?'+':'!')+v:v)))+`<div class="out">${md(t(...m))}</div>`)};
  d();onseg(el,'t',v=>{s=s.includes(v)?s.filter(x=>x!==v):[...s,v].sort();d()})};

// index lookup
W.index=el=>{
  const R=[['1338','Dawn Thunder','123'],['1339','Vanilla Roses To Nowhere','123'],['1340','Tired Flounders','126'],['1341','Hasty Exit','123'],['1342','Plastic Paradise','126']];let k=0;
  const d=()=>{const v=['123','126'][k],pt=[[1,2,4],[3,5]][k];put(el,wt('search',['ابحث باستخدام الفهرس','Look up with the index'])+seg([['لوحات الرسام 123','Paintings by 123'],['لوحات الرسام 126','Paintings by 126']],k,'t')+
   tset(tbl(t('الفهرس','PAINTING index'),['PAINTER_NUM (key)','Pointers'],[['123','1, 2, 4'],['126','3, 5']].map((r,i)=>i===k?r.map(x=>'~'+x):r)),'→',tbl('PAINTING',['row','*PAINTING_NUM','PAINTING_TITLE','#PAINTER_NUM'],R.map((r,i)=>[String(i+1),...r].map(x=>pt.includes(i+1)?'~'+x:x))))+
   `<div class="out">${md(t(`بدل ما يفحص الـ DBMS الجدول كله، يروح للمفتاح \`${v}\` في الفهرس، ويلقى المؤشرات (${pt.join('، ')})، ويقفز مباشرة لهذي الصفوف.`,`Instead of scanning the whole table, the DBMS finds key \`${v}\` in the index, reads the pointers (${pt.join(', ')}) and jumps straight to those rows.`))}</div>`)};
  d();onseg(el,'t',v=>{k=v;d()})};

// read crow's foot symbols in both directions
W.crow=el=>{
  let a=2,b=0;const K=['0N','1N','11','01'],L=['(0,N)','(1,N)','(1,1)','(0,1)'];
  const A=[['صفر أو أكثر','zero or many'],['واحد أو أكثر','one or many'],['واحد فقط','exactly one'],['صفر أو واحد','zero or one']];
  const d=()=>{const M=i=>i<2,ty=M(a)&&M(b)?'M:N':M(a)||M(b)?'1:M':'1:1';
   put(el,wt('eye',['اقرأ رموز قدم الغراب','Read the Crow\'s Foot symbols'])+`<p>${t('الرمز جنب COURSE:','Symbol next to COURSE:')}</p>`+seg(L,a,'a')+`<p>${t('الرمز جنب CLASS:','Symbol next to CLASS:')}</p>`+seg(L,b,'b')+fig(rel('COURSE','CLASS','generates',K[a],K[b],{ta:L[a],tb:L[b],bx:360}))+
   `<div class="out"><ul style="margin:0"><li>${md(t(`كل **COURSE** يرتبط بـ **${A[b][0]}** من CLASS (نقرأ الرمز البعيد، اللي جنب CLASS).`,`Each **COURSE** relates to **${A[b][1]}** CLASS (read the far symbol, next to CLASS).`))}</li><li>${md(t(`كل **CLASS** يرتبط بـ **${A[a][0]}** من COURSE (نقرأ الرمز اللي جنب COURSE).`,`Each **CLASS** relates to **${A[a][1]}** COURSE (read the symbol next to COURSE).`))}</li><li>${t('نوع العلاقة:','Connectivity:')} ${ty}</li></ul></div>`)};
  d();onseg(el,'a',v=>{a=v;d()});onseg(el,'b',v=>{b=v;d()})};

// does A -> B hold in this table?
W.fd=el=>{
  const C=['PROJ_NUM','PROJ_NAME','EMP_NUM','EMP_NAME','JOB_CLASS','CHG_HOUR','HOURS'];
  const R=[['15','Evergreen','103','June E. Arbough','Elect. Engineer','84.50','23.8'],['15','Evergreen','101','John G. News','Database Designer','105.00','19.4'],['15','Evergreen','105','Alice K. Johnson','Database Designer','105.00','35.7'],['18','Amber Wave','104','Anne K. Ramoras','Systems Analyst','96.75','32.4'],['22','Rolling Tide','105','Alice K. Johnson','Database Designer','105.00','64.7'],['22','Rolling Tide','104','Anne K. Ramoras','Systems Analyst','96.75','48.4'],['25','Starflight','101','John G. News','Database Designer','105.00','56.3']];
  let a=[2],b=3;const d=()=>{let bad=null;const g={};R.forEach((r,i)=>{const k=a.map(x=>r[x]).join('|');if(k in g&&R[g[k]][b]!==r[b]&&!bad)bad=[g[k],i];if(!(k in g))g[k]=i});
   const n=a.map(i=>C[i]).join(', '),self=a.includes(b);
   put(el,wt('search',['مختبر الاعتمادية: هل A → B صحيحة؟','Dependency lab: does A → B hold?'])+`<p>${t('المحدِّد A (تقدر تختار أكثر من عمود):','Determinant A (you can pick several):')}</p>`+seg(C,a,'a')+`<p>${t('التابع B:','Dependent B:')}</p>`+seg(C,b,'b')+
   tbl('DATA_ORG_1NF',C.map((c,i)=>(i===0||i===2?'*':'')+c),R.map((r,i)=>r.map((v,j)=>bad&&bad.includes(i)&&(a.includes(j)||j===b)?(j===b?'!':'~')+v:!bad&&a.length&&j===b?'+'+v:v)))+
   `<div class="out">${!a.length?t('اختر عمود واحد على الأقل لـ A.','Pick at least one column for A.'):self?t('B موجود أصلا داخل A، فالاعتمادية بديهية (trivial). اختر B مختلف.','B is already inside A, so the dependency is trivial. Pick another B.'):md(bad?t(`**لا.** نفس قيمة A تكررت (الصفين ${bad.map(x=>x+1).join(' و ')}) لكن قيمة \`${C[b]}\` اختلفت. إذن \`${n}\` ما يحدد \`${C[b]}\`.`,`**No.** The same A value repeats (rows ${bad.map(x=>x+1).join(' and ')}) with different \`${C[b]}\` values, so \`${n}\` does not determine \`${C[b]}\`.`):t(`**نعم في هذي البيانات:** \`${n} → ${C[b]}\`. كل ما تكررت قيمة A طلعت نفس قيمة B. تذكّر: القرار النهائي من قواعد العمل، مو من عينة صفوف.`,`**Yes in this data:** \`${n} → ${C[b]}\`. Whenever A repeats, B is the same. The final word comes from the business rules, not a sample of rows.`))}</div>`)};
  d();onseg(el,'a',v=>{a=a.includes(v)?a.filter(x=>x!==v):[...a,v].sort();d()});onseg(el,'b',v=>{b=v;d()})};
