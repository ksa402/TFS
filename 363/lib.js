// Shared helpers: language, text dressing (abbreviations), tables and SVG diagrams.
let LANG='ar';
const t=(a,e)=>LANG==='ar'?a:(e===undefined?a:e);
const LEC=[];const REG=[];const W={};
const store={get(k,d){try{const v=localStorage.getItem('net363.'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem('net363.'+k,JSON.stringify(v))}catch(e){}}};

const ABK=Object.keys(ABBR).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[/]/g,'\\/')).join('|');
// same letters, different meaning in one chapter
const ABX={'MAC@8':['Message Authentication Code','رمز التحقق من الرسالة'],'IP@11':['Intellectual Property','الملكية الفكرية'],'ECC@11':['Essential Cybersecurity Controls','الضوابط الأساسية للأمن السيبراني'],'RSA@10':['RSA Security','شركة أمنية تعرضت لهجوم APT']};const abOf=k=>ABX[k]||ABBR[k];
const TOK=new RegExp(`(?<![\\w/-])(${ABK})(?![\\w])|((?<![\\w.])\\d+(?:\\.\\d+){2,3}(?![\\w.]))`,'g');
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
    const prose=!btn&&!p.closest('.wt,h4')&&p.closest('p,li,dd,td,.b');
    const f=document.createDocumentFragment();let i=0,m;const d=n.data;
    while(m=TOK.exec(d)){
      f.append(d.slice(i,m.index));i=m.index+m[0].length;
      if(m[2]){const b=document.createElement('bdi');b.className='x';b.textContent=m[2];f.append(b);continue}
      const ak=ABX[m[1]+'@'+(p.closest('[data-ch]')?.dataset.ch)]?m[1]+'@'+p.closest('[data-ch]').dataset.ch:m[1],a=abOf(ak),el=document.createElement('abbr');el.textContent=m[1];
      el.dataset.k=ak;if(!btn)el.tabIndex=0;else el.title=a[0]+' - '+a[1];f.append(el);
      // keep a standard's number next to its name: FIPS 199 (…)
      const no=prose&&!S.has(m[1])&&d.slice(i).match(/^ \d{3,5}(?:-\d+)?(?![\d.])/);if(no){f.append(no[0]);i+=no[0].length;TOK.lastIndex=i}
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
bug:'<rect x="8" y="8" width="8" height="12" rx="4"/><path d="M9 8a3 3 0 0 1 6 0M12 12v8M3 13h5M16 13h5M4 7l4 3M20 7l-4 3M4 20l4-3M20 20l-4-3"/>',
fire:'<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-2.5 1-4 2.5-5.5C9 11 10 12 11 12c1-3-1-6 1-10z"/>',
water:'<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>',
bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
door:'<path d="M5 21V3h12v18M3 21h18M13.5 12h.01"/>',
cam:'<path d="M3 7h12v10H3zM15 10.5l6-3v9l-6-3z"/>',
wifi:'<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10.5 10.5 0 0 1 14 0M8.5 16a5.5 5.5 0 0 1 7 0M12 19.5h.01"/>',
finger:'<path d="M6 11a6 6 0 0 1 12 0c0 4-.5 7-1.5 9M9 20c1-3 1-6 1-9a2 2 0 0 1 4 0c0 4-.5 7-1.5 10M3.5 15c.5-1.5.5-3 .5-4M6 18c.7-2 1-4 1-6"/>',
law:'<path d="M12 3v18M7 21h10M4 7h16M4 7l-2.5 7h5zM20 7l-2.5 7h5z"/>',
brick:'<path d="M3 5h18v14H3zM3 9.7h18M3 14.3h18M9 5v4.7M15 5v4.7M6 9.7v4.6M12 9.7v4.6M18 9.7v4.6M9 14.3V19M15 14.3V19"/>',
router:'<rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 16.5h.01M11 16.5h6M7 13V5M17 13V5"/>',
phone:'<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18.5h2"/>',
card:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
bell:'<path d="M5 17h14l-2-3V10a5 5 0 0 0-10 0v4zM10 20h4"/>',
target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
mask:'<path d="M3 6c6-2 12-2 18 0 0 8-3 14-9 15C6 20 3 14 3 6zM7 11c1.5-1 3-1 4 0M13 11c1.5-1 3-1 4 0M9 16c2 1.5 4 1.5 6 0"/>',
temp:'<path d="M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0zM12 9v8"/>',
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
const NT={tip:['bulb','للتوضيح','In plain words'],exam:['pencil','ركّز عليها','Remember this'],diff:['warn','انتبه: فرق داخل السلايدات','Watch out: the slides differ here'],yic:['site','مثال من YIC','Example at YIC'],ex:['eye','مثال','Example']};
const note=(k,a,e,ti)=>`<div class="note ${k}">${ic(NT[k][0])}<div><b>${ti?md(t(...ti)):t(NT[k][1],NT[k][2])}</b><p>${md(t(a,e))}</p></div></div>`;
const tiles=(x,w,)=>`<div class="tiles"${w?` style="--tw:${w}px"`:''}>${x.map(([i,ti,b,c])=>`<div class="tile ${c||''}">${i?ic(i):''}<b>${md(t(...ti))}</b>${b?`<span class="b">${md(t(...b))}</span>`:''}</div>`).join('')}</div>`;
const flow=(...x)=>`<ol class="flow">${x.map(([a,b])=>`<li><b>${md(t(...a))}</b>${b?`<span class="b">${md(t(...b))}</span>`:''}</li>`).join('')}</ol>`;
const tree=(n)=>{const [a,s,k]=n;return `<div class="tree"><span class="nd">${md(t(...a))}${s?`<small>${md(t(...s))}</small>`:''}</span>${k?`<div class="kids">${k.map(tree).join('')}</div>`:''}</div>`};
// prose comparison table; cells are [ar,en] or a plain string
const cell=c=>md(Array.isArray(c)?t(...c):c);
const cmp=(hd,rows)=>`<table class="ct"><thead><tr>${hd.map(c=>`<th>${cell(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map((c,i)=>i?`<td data-l="${cell(hd[i]).replace(/<[^>]+>/g,'')}">${cell(c)}</td>`:`<th>${cell(c)}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
const fig=(b,a,e)=>`<figure><div class="scroll">${b}</div>${a?`<figcaption>${md(t(a,e))}</figcaption>`:''}</figure>`;
const code=s=>`<pre>${s}</pre>`;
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
const tx=(x,y,s,c='',a='middle')=>`<text x="${x}" y="${y}" text-anchor="${a}" class="${c}">${dirOf(s)==='rtl'?'\u2067'+s+'\u2069':s}</text>`;
// network / flow picture. nodes: [id,cx,cy,w,label,icon,class]  links: [from,to,label,{c,dash,both,dy}]  zones: [x,y,w,h,label,class]
const L=x=>Array.isArray(x)?t(...x):x;
function net(W0,H0,nodes,links=[],zones=[]){
  const N={};let o='';
  zones.forEach(([x,y,w,h,l,c])=>{o+=`<rect class="zn ${c||''}" x="${x}" y="${y}" width="${w}" height="${h}" rx="12"/>`+tx(x+w/2,y+19,L(l),'zl')});
  nodes.forEach(([id,x,y,w,l,i,c])=>{const ls=String(L(l)).split('\n');N[id]={x,y,w,ls,i,c:c||'',h:(i?32:10)+ls.length*18+(i?6:8)}});
  const edge=(n,dx,dy)=>{const k=Math.min(dx?(n.w/2+3)/Math.abs(dx):9e9,dy?(n.h/2+3)/Math.abs(dy):9e9);return [n.x+dx*k,n.y+dy*k]};
  let lb='';
  links.forEach(([a,b,l,p={}])=>{const A=N[a],B=N[b],s=p.shift||0;let dx=B.x-A.x,dy=B.y-A.y;const q=Math.hypot(dx,dy),ox=-dy/q*s,oy=dx/q*s;
    let [x1,y1]=edge(A,dx,dy),[x2,y2]=edge(B,-dx,-dy);x1+=ox;x2+=ox;y1+=oy;y2+=oy;
    const u=(x2-x1)/Math.hypot(x2-x1,y2-y1),v=(y2-y1)/Math.hypot(x2-x1,y2-y1);
    const hd=(x,y,u,v)=>`<path class="ah ${p.c||''}" d="M${x} ${y}L${x-u*11-v*6} ${y-v*11+u*6}L${x-u*11+v*6} ${y-v*11-u*6}z"/>`;
    o+=`<path class="ar ${p.c||''}" d="M${x1} ${y1}L${x2} ${y2}"${p.dash?' stroke-dasharray="7 5"':''}/>`+(p.line?'':hd(x2,y2,u,v))+(p.both?hd(x1,y1,-u,-v):'');
    if(p.x)lb+=tx((x1+x2)/2,(y1+y2)/2+9,'✕','xx');
    if(l)String(L(l)).split('\n').forEach((z,i,r)=>lb+=tx((x1+x2)/2+(p.dx||0),(y1+y2)/2-7+(p.dy||0)-(r.length-1-i)*16,z,'lb '+(p.c||'')))});
  Object.values(N).forEach(n=>{o+=`<rect class="nb ${n.c}" x="${n.x-n.w/2}" y="${n.y-n.h/2}" width="${n.w}" height="${n.h}" rx="9"/>`;
    if(n.i)o+=`<svg class="ni ${n.c}" x="${n.x-13}" y="${n.y-n.h/2+7}" width="26" height="26" viewBox="0 0 24 24">${IC[n.i]}</svg>`;
    n.ls.forEach((z,i)=>o+=tx(n.x,n.y-n.h/2+(n.i?48:21)+i*18,z,(i?'n2 ':'n1 ')+n.c))});
  return svg(W0,H0,o+lb)}
// horizontal chain of boxes with arrows: items [label,icon,class], links labels
function chain(items,labs=[],w=126,gap=64){const n=items.length;return net(n*w+(n-1)*gap+16,labs.some(Boolean)?96:92,items.map(([l,i,c],k)=>['n'+k,8+w/2+k*(w+gap),46,w,l,i,c]),items.slice(1).map((_,k)=>['n'+k,'n'+(k+1),labs[k]||'']))}
// concentric layers, outermost first
function rings(xs){const n=xs.length,W=560,rh=34,H=n*rh*2+20;let o='';xs.forEach((l,i)=>{const p=i*rh;o+=`<rect class="rg r${i%4}" x="${8+p*1.35}" y="${8+p}" width="${W-16-p*2.7}" height="${H-16-p*2}" rx="${18-i*2}"/>`+tx(W/2,8+p+22+(i===n-1?(H-16-p*2)/2-18:0),L(l),i===n-1?'n1 rc':'n1')});return svg(W,H,o)}
// labelled bars: [label,value 0..100,text,class]
const bars=xs=>`<div class="brs">${xs.map(([l,v,x,c])=>`<div><span>${md(L(l))}</span><i class="${c||''}"><b style="width:${v}%"></b></i><small>${md(L(x||''))}</small></div>`).join('')}</div>`;
// case study made of steps, and the slides' own knowledge check
const kase=(ti,...steps)=>w('steps',{ti,i:'folder',steps});
const kc=(...qs)=>w('kc',{qs});
const talk=(...x)=>x.map(([q,a])=>ask(q,a)).join('');

// ---------- registration ----------
const lecture=(n,ar,en,da,de,secs)=>{LEC[n]={n,ar,en,da,de,secs}};
const part=(ar,en)=>({part:[ar,en]});
const S=(ar,en,sl,body)=>({ar,en,sl,body});
// widget placeholder
const w=(name,cfg)=>`<div class="w" data-w="${name}" data-i="${REG.push(cfg)-1}"></div>`;
function hydrate(root){root.querySelectorAll('[data-w]').forEach(el=>{W[el.dataset.w](el,REG[el.dataset.i])})}
