// Shared helpers: language, text dressing (abbreviations), tables and SVG diagrams.
let LANG='ar';
const t=(a,e)=>LANG==='ar'?a:(e===undefined?a:e);
const LEC=[];const REG=[];const W={};
const store={get(k,d){try{const v=localStorage.getItem('cs311.'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('cs311.'+k,JSON.stringify(v))}catch(e){}}};

// key: [full English name, Arabic meaning]
const ABBR={
'DBMS':['Database Management System','نظام إدارة قواعد البيانات'],
'RDBMS':['Relational Database Management System','نظام إدارة قواعد البيانات العلائقية'],
'OODBMS':['Object-Oriented Database Management System','نظام إدارة قواعد بيانات كائنية التوجه'],
'O/RDBMS':['Object/Relational Database Management System','نظام إدارة قواعد بيانات كائني/علائقي'],
'SQL':['Structured Query Language','لغة الاستعلام المهيكلة'],
'SEQUEL':['Structured English Query Language','لغة الاستعلام الإنجليزية المهيكلة (الاسم القديم لـ SQL)'],
'NoSQL':['Not Only SQL','ليس SQL فقط، أي قواعد بيانات غير علائقية'],
'API':['Application Programming Interface','واجهة برمجة التطبيقات'],
'APIs':['Application Programming Interfaces','واجهات برمجة التطبيقات'],
'XML':['Extensible Markup Language','لغة الترميز القابلة للتوسيع'],
'JSON':['JavaScript Object Notation','صيغة نصية لتمثيل البيانات على شكل كائنات'],
'PC':['Personal Computer','حاسب شخصي'],
'DP':['Data Processing','معالجة البيانات'],
'ERM':['Entity Relationship Model','نموذج الكيانات والعلاقات'],
'ERD':['Entity Relationship Diagram','مخطط الكيانات والعلاقات'],
'ERDs':['Entity Relationship Diagrams','مخططات الكيانات والعلاقات'],
'ER':['Entity Relationship','الكيان والعلاقة'],
'OO':['Object-Oriented','كائني التوجه'],
'OODM':['Object-Oriented Data Model','نموذج البيانات الكائني التوجه'],
'ERDM':['Extended Relational Data Model','نموذج البيانات العلائقي الموسّع'],
'UML':['Unified Modeling Language','لغة النمذجة الموحدة'],
'DML':['Data Management Language','لغة إدارة (معالجة) البيانات'],
'DDL':['Data Definition Language','لغة تعريف البيانات'],
'ANSI':['American National Standards Institute','المعهد الوطني الأمريكي للمعايير'],
'SPARC':['Standards Planning and Requirements Committee','لجنة تخطيط المعايير والمتطلبات'],
'IoT':['Internet of Things','إنترنت الأشياء'],
'PK':['Primary Key','المفتاح الأساسي'],'FK':['Foreign Key','المفتاح الأجنبي'],
'UNF':['Unnormalized Form','الشكل غير المطبَّع'],
'1NF':['First Normal Form','الشكل الطبيعي الأول'],'2NF':['Second Normal Form','الشكل الطبيعي الثاني'],
'3NF':['Third Normal Form','الشكل الطبيعي الثالث'],'4NF':['Fourth Normal Form','الشكل الطبيعي الرابع'],
'BCNF':['Boyce-Codd Normal Form','شكل بويس-كود الطبيعي'],
'MVD':['Multivalued Dependency','اعتمادية متعددة القيم'],'MVDs':['Multivalued Dependencies','اعتماديات متعددة القيم'],
'SDLC':['Systems Development Life Cycle','دورة حياة تطوير الأنظمة'],
'DBLC':['Database Life Cycle','دورة حياة قاعدة البيانات'],
'CASE':['Computer-Aided Systems Engineering','هندسة الأنظمة بمساعدة الحاسب'],
'ERP':['Enterprise Resource Planning','نظام تخطيط موارد المؤسسة'],
'HR':['Human Resources','الموارد البشرية'],'GUI':['Graphical User Interface','واجهة المستخدم الرسومية'],
'SSD':['Solid State Drive','قرص تخزين إلكتروني سريع'],'HDD':['Hard Disk Drive','قرص صلب ميكانيكي'],
'CPU':['Central Processing Unit','وحدة المعالجة المركزية'],'I/O':['Input/Output','عمليات الإدخال والإخراج'],
'IBM':['International Business Machines','شركة آي بي إم'],
'DBA':['Database Administrator','مدير قاعدة البيانات'],
'YTD':['Year To Date','من بداية السنة إلى اليوم'],'DSS':['Decision Support System','نظام دعم القرار'],
'GPA':['Grade Point Average','المعدل التراكمي'],'DOB':['Date of Birth','تاريخ الميلاد'],
'VIN':['Vehicle Identification Number','رقم تعريف المركبة (رقم الهيكل)'],
'DFD':['Data Flow Diagram','مخطط تدفق البيانات'],'DFDs':['Data Flow Diagrams','مخططات تدفق البيانات'],
'5NF':['Fifth Normal Form','الشكل الطبيعي الخامس'],'SSN':['Social Security Number','رقم الضمان الاجتماعي (رقم هوية شخصي)'],
'VMS':['Virtual Memory System','نظام تشغيل يدعم ملفات VSAM'],'VSAM':['Virtual Storage Access Method','طريقة الوصول للتخزين الافتراضي (ملفات IBM)'],
'IMS':['Information Management System','نظام إدارة المعلومات من IBM (هرمي)'],'ADABAS':['Adaptable Database System','نظام قاعدة بيانات قابل للتكيف'],
'IDS-II':['Integrated Data Store II','مخزن البيانات المتكامل (شبكي)'],'DB2':['Database 2','نظام قاعدة بيانات علائقي من IBM'],'UDB':['Universal Database','قاعدة البيانات الشاملة (إصدار من DB2)'],
'AI':['Artificial Intelligence','الذكاء الاصطناعي'],'IT':['Information Technology','تقنية المعلومات'],'ID':['Identifier','معرّف أو رقم تعريفي'],'DB':['Database','قاعدة بيانات'],
'MS':['Microsoft','شركة مايكروسوفت'],'O/R':['Object/Relational','كائني/علائقي'],'N/A':['Not Applicable','لا ينطبق'],'MWF':['Monday, Wednesday, Friday','الاثنين والأربعاء والجمعة'],'TTh':['Tuesday, Thursday','الثلاثاء والخميس'],
'SAP':['Systems, Applications and Products','شركة أنظمة الأعمال SAP'],'HANA':['High-performance Analytic Appliance','قاعدة بيانات SAP السريعة'],
'RDS':['Relational Database Service','خدمة قواعد البيانات العلائقية من أمازون'],
'1:M':['One-to-Many','واحد إلى كثير'],'M:N':['Many-to-Many','كثير إلى كثير'],'1:1':['One-to-One','واحد إلى واحد'],'M:1':['Many-to-One','كثير إلى واحد'],
};
const ABK=Object.keys(ABBR).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[/]/g,'\\/')).join('|');
const TOK=new RegExp(`(?<![\\w/])(${ABK})(?![\\w]|:N|\\/R)|(\\((?:\\d+|N|M), ?(?:\\d+|N|M)\\)|\\b[01][:.][.]?[1M*]|\\d+\\.\\.(?:\\d+|\\*)|M:N:N)`,'g');
// Wrap abbreviations and number tokens so they read left-to-right in Arabic, and spell out
// each abbreviation the first time it appears in a section.
function dress(root){
  const seen=new Map();
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode(n){
    if(!n.data.trim())return 2;const p=n.parentElement;
    return p.closest('svg,code,pre,script,.dt,abbr,.full,[data-raw]')?2:1}});
  const list=[];while(w.nextNode())list.push(w.currentNode);
  for(const n of list){
    TOK.lastIndex=0;if(!TOK.test(n.data))continue;TOK.lastIndex=0;
    const p=n.parentElement,scope=p.closest('.s,.lh,.qa,.fc')||root;
    if(!seen.has(scope))seen.set(scope,new Set());const S=seen.get(scope);
    const btn=p.closest('button,summary,a,h1,h2,h3,.nd');
    const prose=!btn&&p.closest('p,li,dd,td,.b');
    const f=document.createDocumentFragment();let i=0,m;const d=n.data;
    while(m=TOK.exec(d)){
      f.append(d.slice(i,m.index));i=m.index+m[0].length;
      if(m[2]){const b=document.createElement('bdi');b.className='x';b.textContent=m[2];f.append(b);continue}
      const a=ABBR[m[1]],el=document.createElement('abbr');el.textContent=m[1];
      el.dataset.k=m[1];if(!btn)el.tabIndex=0;else el.title=a[0]+' - '+a[1];f.append(el);
      if(prose&&!S.has(m[1])&&!/^\s*[(（]/.test(d.slice(i))){
        S.add(m[1]);const s=document.createElement('span');s.className='full';
        const has=prose.textContent.toLowerCase().includes(a[0].toLowerCase());
        const inp=d[m.index-1]==='(';if(!has||LANG==='ar'){s.innerHTML=inp?` = ${has?'':`<bdi>${a[0]}</bdi>`}${LANG==='ar'?(has?'':'، ')+a[1]:''}`:LANG==='ar'?(has?` (${a[1]})`:` (<bdi>${a[0]}</bdi>، ${a[1]})`):` (${a[0]})`;f.append(s)}
      }
    }
    f.append(d.slice(i));n.replaceWith(f);
  }
}
const md=s=>String(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/`(.+?)`/g,'<code>$1</code>');

// ---------- icons ----------
const IC={
db:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
table:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
key:'<circle cx="8" cy="15" r="4.5"/><path d="M11.5 11.5 20 3M16 7l3 3"/>',
lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',
users:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20c.7-4 3-6 7-6s6.3 2 7 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5c2.3.700 3.6 2.5 4 5.5"/>',
file:'<path d="M6 2h8l5 5v15H6zM14 2v5h5M9 13h6M9 17h6"/>',
folder:'<path d="M3 6h6l2 2h10v12H3z"/>',
chart:'<path d="M4 3v17h17M8 16v-5M12 16V7M16 16v-8M20 16v-3"/>',
gear:'<circle cx="12" cy="12" r="3.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
server:'<rect x="4" y="3" width="16" height="7" rx="1.5"/><rect x="4" y="14" width="16" height="7" rx="1.5"/><path d="M8 6.5h.01M8 17.5h.01M12 6.5h5M12 17.5h5"/>',
cloud:'<path d="M7 19a5 5 0 0 1-.5-10A6 6 0 0 1 18 9.5 4.8 4.8 0 0 1 17.5 19z"/>',
shield:'<path d="M12 2 4 5v6c0 5 3.4 9 8 11 4.6-2 8-6 8-11V5zM8.5 12l2.5 2.5L15.5 10"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
check:'<path d="m4 12.5 5 5L20 6.5"/>',x:'<path d="M5 5l14 14M19 5 5 19"/>',
warn:'<path d="M12 3 2 20h20zM12 10v4.5M12 17.5h.01"/>',
code:'<path d="m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
link:'<path d="M10 14a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-1.5 1.5M14 10a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l1.5-1.5"/>',
eye:'<path d="M2 12c2.5-4.5 6-7 10-7s7.5 2.5 10 7c-2.5 4.5-6 7-10 7s-7.5-2.5-10-7z"/><circle cx="12" cy="12" r="3"/>',
disk:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 6a6 6 0 0 1 6 6"/>',
pencil:'<path d="m4 20 1-5L16 4l4 4L9 19zM14 6l4 4"/>',
bulb:'<path d="M9 18h6M10 21h4M8 15a6.5 6.5 0 1 1 8 0c-.7.700-1 1.5-1 3H9c0-1.5-.3-2.3-1-3z"/>',
refresh:'<path d="M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5"/>',
search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5.5 5.5"/>',
split:'<path d="M12 3v6M12 9 5 15v6M12 9l7 6v6"/>',
mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 7 9-7"/>',
money:'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 9.5v5M18 9.5v5"/>',
plus:'<path d="M12 4v16M4 12h16"/>',trash:'<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6"/>',
layers:'<path d="m12 3 9 5-9 5-9-5zM3 12.5l9 5 9-5M3 17l9 5 9-5"/>',
pc:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M9 20h6M12 16v4"/>',
site:'<path d="M4 21V5l8-3v19M12 8h8v13M2 21h20M7 8h2M7 12h2M7 16h2M15 12h2M15 16h2"/>',
car:'<path d="M3 16v-4l2.5-5.5h13L21 12v4zM3 12h18M5 16v3M19 16v3M7 14h.01M17 14h.01"/>',
chat:'<path d="M3 4h18v13H10l-5 4v-4H3z"/>',list:'<path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
box:'<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/>',
globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 4 6 4 9s-1 6-4 9c-3-3-4-6-4-9s1-6 4-9z"/>',
book:'<path d="M12 6c-2-2-5-2.5-9-2.5V19c4 0 7 .5 9 2.5 2-2 5-2.5 9-2.5V3.5c-4 0-7 .5-9 2.5zM12 6v15"/>',
quiz:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.6 2.6 0 1 1 3.5 2.5c-.7.300-1 .8-1 1.7M12 17h.01"/>',
cards:'<rect x="3" y="7" width="13" height="14" rx="2"/><path d="M7 7V3h14v14h-5"/>',
home:'<path d="m3 11 9-8 9 8M6 9v12h12V9"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19"/>',
moon:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'};
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]||''}</svg>`;

// ---------- content blocks ----------
const p=(a,e)=>`<p>${md(t(a,e))}</p>`;
const h=(a,e)=>`<h3>${md(t(a,e))}</h3>`;
const ul=(...x)=>`<ul>${x.map(i=>`<li>${md(t(...i))}</li>`).join('')}</ul>`;
const ol=(...x)=>ul(...x).replace(/ul>/g,'ol>');
const defs=(...x)=>`<dl class="defs">${x.map(([k,a,e])=>`<div><dt>${md(Array.isArray(k)?t(...k):k)}</dt><dd>${md(t(a,e))}</dd></div>`).join('')}</dl>`;
const NT={tip:['bulb','للتوضيح','In plain words'],exam:['pencil','ركّز عليها','Remember this'],diff:['warn','انتبه: فرق داخل السلايدات','Watch out: the slides differ here'],ex:['eye','مثال','Example']};
const note=(k,a,e,ti)=>`<div class="note ${k}">${ic(NT[k][0])}<div><b>${ti?md(t(...ti)):t(NT[k][1],NT[k][2])}</b><p>${md(t(a,e))}</p></div></div>`;
const tiles=(x,w,)=>`<div class="tiles"${w?` style="--tw:${w}px"`:''}>${x.map(([i,ti,b,c])=>`<div class="tile ${c||''}">${i?ic(i):''}<b>${md(t(...ti))}</b>${b?`<span class="b">${md(t(...b))}</span>`:''}</div>`).join('')}</div>`;
const flow=(...x)=>`<ol class="flow">${x.map(([a,b])=>`<li><b>${md(t(...a))}</b>${b?`<span class="b">${md(t(...b))}</span>`:''}</li>`).join('')}</ol>`;
const tree=(n)=>{const [a,s,k]=n;return `<div class="tree"><span class="nd">${md(t(...a))}${s?`<small>${md(t(...s))}</small>`:''}</span>${k?`<div class="kids">${k.map(tree).join('')}</div>`:''}</div>`};
// prose comparison table; cells are [ar,en] or a plain string
const cell=c=>md(Array.isArray(c)?t(...c):c);
const cmp=(hd,rows)=>`<table class="ct"><thead><tr>${hd.map(c=>`<th>${cell(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>i?`<td data-l="${cell(hd[i]).replace(/<[^>]+>/g,'')}">${cell(c)}</td>`:`<th>${cell(c)}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
const fig=(b,a,e)=>`<figure><div class="scroll">${b}</div>${a?`<figcaption>${md(t(a,e))}</figcaption>`:''}</figure>`;
const code=s=>`<pre>${s.replace(/\b(CREATE TABLE|PRIMARY KEY|FOREIGN KEY|REFERENCES|SELECT|FROM|WHERE|INT|CHAR|NUMBER)\b/g,'<u>$1</u>')}</pre>`;
const ask=(q,a)=>`<details class="q"><summary>${md(t(...q))}</summary><div class="qa">${Array.isArray(a)?p(...a):a()}</div></details>`;

// data table: column prefix * = PK, # = FK, *# both. Cell prefix ! bad, + good, ~ highlight
function tbl(name,cols,rows){
  const H=cols.map(c=>{const k=c.match(/^[*#]*/)[0],n=c.slice(k.length);
    return `<th class="${k[0]==='*'?'pk':k?'fk':''}">${n}${k?`<i>${k==='*'?'PK':k==='#'?'FK':'PK, FK'}</i>`:''}</th>`}).join('');
  const R=rows.map(r=>`<tr>${r.map(v=>{v=String(v);const c={'!':'bad','+':'good','~':'hl'}[v[0]];const s=c?v.slice(1):v;
    return `<td class="${c||(s==='NULL'?'nul':'')}">${s}</td>`}).join('')}</tr>`).join('');
  return `<div class="tb1">${name?`<b>${name}</b>`:''}<div class="scroll"><table class="dt"><thead><tr>${H}</tr></thead><tbody>${R}</tbody></table></div></div>`}
const tset=(...x)=>`<div class="tset">${x.map(i=>i.startsWith('<')?i:`<span class="ar">${i}</span>`).join('')}</div>`;

// ---------- SVG ----------
const svg=(w,h,b)=>`<svg class="d" style="max-width:100%;min-width:${Math.round(Math.max(Math.min(w,300),w*.8))}px" width="${Math.round(w)}" height="${Math.round(h)}" viewBox="0 0 ${Math.round(w)} ${Math.round(h)}" role="img" direction="ltr">${b}</svg>`;
// base direction of a mixed string: any Arabic letter makes it right-to-left
const dirOf=s=>/[\u0600-\u06ff]/.test(s)?'rtl':'ltr';
const tx=(x,y,s,c='',a='middle')=>`<text x="${x}" y="${y}" text-anchor="${a}" class="${c}">${s}</text>`;
// crow's foot end symbol at point (x,y), pointing outward along (dx,dy)
function foot(x,y,dx,dy,k){
  const nx=-dy,ny=dx,P=(a,b)=>`${x+dx*a+nx*b} ${y+dy*a+ny*b}`;
  const bar=a=>`<path class="ln" d="M${P(a,-7)}L${P(a,7)}"/>`,circ=a=>`<circle class="ci" cx="${x+dx*a}" cy="${y+dy*a}" r="5"/>`;
  const crow=`<path class="ln" d="M${P(13,0)}L${P(0,-7)}M${P(13,0)}L${P(0,7)}"/>`;
  return {'11':bar(7)+bar(12),'01':bar(7)+circ(16),'1N':crow+bar(17),'0N':crow+circ(18),'1':bar(9),'N':crow,'':''}[k||'']}
function box(e){
  const A=e.a||[],K=A.some(a=>/^[*#]/.test(a));
  const w=e.w||Math.max(e.n.length*8.6,...A.map(a=>a.replace(/^[*#]+/,'').length*7.7+(K?46:0)))+22;
  return {...e,w,h:e.h||24+(A.length?A.length*19+8:26),K,A}}
const DIR={l:[-1,0],r:[1,0],t:[0,-1],b:[0,1]};
function erd(ents,rels){
  const E={};ents.forEach(e=>E[e.id||e.n]=box(e));
  let out='',W0=0,H0=0;
  for(const r of rels){
    const pt=(e,s,o=.5)=>({l:[e.x,e.y+e.h*o],r:[e.x+e.w,e.y+e.h*o],t:[e.x+e.w*o,e.y],b:[e.x+e.w*o,e.y+e.h]}[s]);
    const a=E[r.a],b=E[r.b],sa=r.sa||'r',sb=r.sb||'l';let [x1,y1]=pt(a,sa,r.oa),[x2,y2]=pt(b,sb,r.ob);
    // straighten connectors when the two boxes face each other
    if(!r.via&&r.a!==r.b){const V='tb'.includes(sa);if(V==='tb'.includes(sb)){const p=V?'x':'y',z=V?'w':'h',lo=Math.max(a[p],b[p])+9,hi=Math.min(a[p]+a[z],b[p]+b[z])-9,A=V?x1:y1,B=V?x2:y2;
      if(hi>=lo&&(!V||Math.abs(A-B)<30)&&!(r.oa!==undefined&&r.ob!==undefined&&Math.abs(A-B)>16)){const g=r.oa!==undefined?A:r.ob!==undefined?B:(A+B)/2,c=Math.min(hi,Math.max(lo,g));if(V)x1=x2=c;else y1=y2=c}}}
    const va='tb'.includes(sa),vb='tb'.includes(sb);let d,lx,ly;
    if(r.via){d=`M${x1} ${y1}`+r.via.map(q=>`L${q[0]} ${q[1]}`).join('')+`L${x2} ${y2}`;[lx,ly]=r.lp;r.via.forEach(q=>{W0=Math.max(W0,q[0]);H0=Math.max(H0,q[1])})}
    else if(va&&vb){const m=(y1+y2)/2;d=`M${x1} ${y1}L${x1} ${m}L${x2} ${m}L${x2} ${y2}`;lx=(x1+x2)/2;ly=m+4}
    else if(!va&&!vb){const m=(x1+x2)/2;d=`M${x1} ${y1}L${m} ${y1}L${m} ${y2}L${x2} ${y2}`;lx=m;ly=(y1+y2)/2-8}
    else{d=va?`M${x1} ${y1}L${x1} ${y2}L${x2} ${y2}`:`M${x1} ${y1}L${x2} ${y1}L${x2} ${y2}`;lx=va?x1:x2;ly=va?y2-8:y1-8}
    out+=`<path class="ln" d="${d}"${r.dash?' stroke-dasharray="7 5"':''}/>`+foot(x1,y1,...DIR[sa],r.ca)+foot(x2,y2,...DIR[sb],r.cb);
    if(r.l)out+=tx(lx,ly,r.l,'lb');
    const ct=(x,y,s,v,o)=>v?tx(x+DIR[s][0]*24+(DIR[s][0]?0:24),y+DIR[s][1]*20+(DIR[s][0]?22:5),v,'card'):'';
    out+=ct(x1,y1,sa,r.ta)+ct(x2,y2,sb,r.tb)}
  for(const e of Object.values(E)){
    W0=Math.max(W0,e.x+e.w);H0=Math.max(H0,e.y+e.h);const kx=e.K?46:0;
    out+=`<rect class="bx" x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" rx="5"/><path class="hd" d="M${e.x} ${e.y+24}v-19a5 5 0 0 1 5-5h${e.w-10}a5 5 0 0 1 5 5v19z"/>`+tx(e.x+e.w/2,e.y+17,e.n,'ht');
    if(kx)out+=`<path class="bx" d="M${e.x+kx} ${e.y+24}v${e.h-24}"/>`;
    e.A.forEach((a,i)=>{const k=a.match(/^[*#]*/)[0],y=e.y+42+i*19;
      out+=tx(e.x+kx+8,y,a.slice(k.length),k[0]==='*'?'pk':'','start');if(k)out+=tx(e.x+kx/2,y,{'*':'PK','#':'FK','*#':'PK,FK'}[k],'kt')})}
  return svg(W0+14,H0+14,out)}
// two entities and one relationship
const rel=(a,b,l,ca,cb,o={})=>erd([{n:a,x:10,y:10,a:o.aa,w:o.aa?undefined:Math.max(100,a.length*9+20)},{n:b,x:o.bx||330,y:10,a:o.ba,w:o.ba?undefined:Math.max(100,b.length*9+20)}],[{a,b,l,ca,cb,...o,aa:0,oa:o.oa,ob:o.ob}]);
// Chen entity: attrs [[name,kind]] kind k=key m=multivalued d=derived
function chen(n,at){
  const cx=330,cy=at.length>5?165:170,full=at.length>5,RX=235,RY=full?118:112;let o='',b='';
  at.forEach(([a,k],i)=>{const an=full?(-90+360/at.length*(i+.5))*Math.PI/180:(180+180*(i)/(at.length-1))*Math.PI/180;
    const x=cx+RX*Math.cos(an),y=cy+RY*Math.sin(an),rx=a.length*4.3+16;
    if(k==='m')o+=`<path class="ln" d="M${cx-3} ${cy-3}L${x-3} ${y-3}M${cx+3} ${cy+3}L${x+3} ${y+3}"/>`;
    else o+=`<path class="ln" d="M${cx} ${cy}L${x} ${y}"${k==='d'?' stroke-dasharray="6 5"':''}/>`;
    b+=`<ellipse class="bx" cx="${x}" cy="${y}" rx="${rx}" ry="19"${k==='d'?' stroke-dasharray="6 5"':''}/>`+(k==='m'?`<ellipse class="bx" cx="${x}" cy="${y}" rx="${rx-4}" ry="15"/>`:'')+tx(x,y+4.5,a,k==='k'?'pk':'')});
  const w=n.length*9+36;
  return svg(660,full?320:210,o+b+`<rect class="hd" x="${cx-w/2}" y="${cy-20}" width="${w}" height="40"/>`+tx(cx,cy+5,n,'ht'))}
// Chen relationship with diamond
function chenRel(a,l,b,ca,cb,o={}){
  const wa=a.length*9+24,wb=b.length*9+24,x0=12+wa,dw=l.length*5+34,cx=x0+85+dw,xb=cx+dw+85;let s=`<path class="ln" d="M${x0} 50H${xb}"/>`;
  s+=`<rect class="bx" x="12" y="30" width="${wa}" height="40"/>`+tx(12+wa/2,55,a)+`<rect class="bx" x="${xb}" y="30" width="${wb}" height="40"/>`+(o.weak?`<rect class="bx" x="${xb+4}" y="34" width="${wb-8}" height="32"/>`:'')+tx(xb+wb/2,55,b);
  s+=`<path class="ci" d="M${cx-dw} 50L${cx} 20L${cx+dw} 50L${cx} 80z"/>`+tx(cx,55,l)+tx(x0+20,42,ca,'card')+tx(xb-20,42,cb,'card')+(o.ka?tx(x0+30,90,o.ka,'card')+tx(xb-30,90,o.kb,'card'):'');
  return svg(xb+wb+12,100,s)}
// UML relationship
function uml(a,l,b,ma,mb){const wa=a.length*9+24,xb=wa+230,wb=b.length*9+24;
  const c=(x,w,n)=>`<rect class="bx" x="${x}" y="14" width="${w}" height="66"/><path class="bx" d="M${x} 38h${w}M${x} 60h${w}"/>`+tx(x+w/2,31,n);
  return svg(xb+wb+12,94,`<path class="ln" d="M${12+wa} 47H${xb}"/>`+c(12,wa,a)+c(xb,wb,b)+tx(wa+36,40,ma,'card')+tx(xb-24,40,mb,'card')+tx((wa+12+xb)/2,68,l,'lb'))}
// dependency diagram. cols '*' = key. arcs: {f:[from idx],t:[to idx],k:'full|part|tran',up:1,lv:level,l:label}
function dep(cols,arcs){
  const cw=cols.map(c=>c.replace('*','').length*8+22),X=[];let x=10;cw.forEach(w=>{X.push(x);x+=w});
  const up=Math.max(0,...arcs.filter(a=>a.up).map(a=>a.lv||1)),dn=Math.max(0,...arcs.filter(a=>!a.up).map(a=>a.lv||1));
  const y0=14+up*30+(up?10:0),H=36;const col={full:'var(--teal)',part:'var(--or)',tran:'var(--red)'};let o='';
  arcs.forEach(a=>{const s=a.up?-1:1,yb=a.up?y0:y0+H,yl=yb+s*(8+(a.lv||1)*28-(a.up?6:0)),c=col[a.k];const m=(i,off)=>X[i]+cw[i]/2+(off||0);
    const off=a.off||0,xs=[...a.f.map(i=>m(i,off)),...a.t.map(i=>m(i,off))];
    o+=`<g style="stroke:${c};fill:none;stroke-width:2.2"><path d="M${Math.min(...xs)} ${yl}H${Math.max(...xs)}"/>${a.f.map(i=>`<path d="M${m(i,off)} ${yb}V${yl}"/>`).join('')}${a.t.map(i=>`<path d="M${m(i,off)} ${yl}V${yb+s*2}"/><path style="fill:${c}" d="M${m(i,off)} ${yb}l-5 ${s*9}h10z"/>`).join('')}</g>`;
    if(a.l)o+=`<text class="lb" style="fill:${c}" x="${(Math.min(...xs)+Math.max(...xs))/2}" y="${yl+(a.up?-6:16)}" text-anchor="middle">${a.l}</text>`});
  cols.forEach((c,i)=>{const k=c[0]==='*';o+=`<rect x="${X[i]}" y="${y0}" width="${cw[i]}" height="${H}" style="fill:${k?'var(--gold)':'var(--card)'};stroke:var(--teal);stroke-width:1.5"/>`+tx(X[i]+cw[i]/2,y0+22,c.replace('*',''),k?'pk':'')});
  return svg(x+10,y0+H+(dn?dn*28+30:8),o)}

// ---------- registration ----------
const lecture=(n,ar,en,da,de,secs)=>{LEC[n]={n,ar,en,da,de,secs}};
const part=(ar,en)=>({part:[ar,en]});
const S=(ar,en,sl,body)=>({ar,en,sl,body});
// widget placeholder
const w=(name,cfg)=>`<div class="w" data-w="${name}" data-i="${REG.push(cfg)-1}"></div>`;
function hydrate(root){root.querySelectorAll('[data-w]').forEach(el=>{W[el.dataset.w](el,REG[el.dataset.i])})}
