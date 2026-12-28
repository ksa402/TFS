// SQL code review. Text and code live here; every table and error message shown comes from
// sqldata.js, which holds real MySQL 8.0 output for exactly the code printed on the page.
const sx=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const KW="CREATE|DATABASE|TABLES|TABLE|USE|DROP|ALTER|ADD|COLUMN|MODIFY|RENAME|TO|AFTER|FIRST|CONSTRAINT|PRIMARY|FOREIGN|KEY|REFERENCES|NOT|NULL|UNIQUE|CHECK|DEFAULT|AUTO_INCREMENT|INT|DECIMAL|VARCHAR|CHAR|DATE|INSERT|INTO|VALUES|UPDATE|SET|DELETE|FROM|SELECT|DISTINCT|WHERE|AND|OR|IN|BETWEEN|LIKE|IS|AS|ORDER|GROUP|BY|HAVING|ASC|DESC|INNER|LEFT|RIGHT|CROSS|JOIN|ON|USING|UNION|INTERSECT|EXCEPT|CASCADE|RESTRICT|COUNT|SUM|AVG|MIN|MAX|REPLACE|SHOW|DESCRIBE";
const sqlHl=s=>s.replace(new RegExp(`('[^'\\n]*')|\\b(${KW})\\b|([<>&])`,"g"),(m,q,k,c)=>q?`<i>${sx(q)}</i>`:k?`<u>${k}</u>`:sx(c));
const sqlPre=(s,c="")=>`<pre class="sq ${c}">${sqlHl(s)}</pre>`;
// one data table: {n:name, c:columns, k:keys, h:header classes, r:rows, m:cell classes}
function sqT(d,label){
  if(!d)return "";
  const K={"*":["pk","PK"],"#":["fk","FK"],"*#":["pk","PK, FK"]};
  const head=d.c.map((c,i)=>{const k=K[d.k?.[i]]||["",""];return `<th class="${d.h?.[i]||k[0]}">${sx(c)}${k[1]?`<i>${k[1]}</i>`:""}</th>`}).join("");
  const body=d.r.map((r,i)=>`<tr>${r.map((v,j)=>`<td class="${d.m?.[i]?.[j]||(v==="NULL"?"nul":"")}">${sx(v)}</td>`).join("")}</tr>`).join("")||`<tr><td colspan="${d.c.length||1}" class="nul">${t("فاضي: ولا صف","Empty: no rows")}</td></tr>`;
  return `<div class="tb1">${label||d.n?`<b>${[label,d.n].filter(Boolean).join(" ")}</b>`:""}<div class="scroll"><table class="dt">${head?`<thead><tr>${head}</tr></thead>`:""}<tbody>${body}</tbody></table></div></div>`}
let sqCap=null; // set by the build script to collect the examples
const LG={
 pick:["الأخضر هو اللي بيطلع في النتيجة.","Green is what ends up in the result."],
 grp:["كل لون مجموعة وحدة، ونفس اللون في النتيجة.","Each color is one group; the result uses the same color."],
 join:["نفس اللون = نفس قيمة المفتاح، فيترابطون.","Same color = same key value, so the rows match."],
 dml:["أخضر = انضاف، أحمر = انحذف، برتقالي = تغير.","Green = added, red = deleted, orange = changed."]};
// X(key, title, request, sql, [[fragment, ar, en]...], options)
function X(k,ti,ask,sql,why,o={}){
  if(sqCap)sqCap.push({k,sql,...o});
  const d=(typeof SQD==="undefined"?{}:SQD)[k]||{},set=(x,l)=>`<div class="tset">${x.map(y=>sqT(y,l)).join("")}</div>`;
  const lines=why.length?`<div class="wy">${why.map(([c,a,e])=>`<div><code>${sx(c)}</code><span>${md(t(a,e))}</span></div>`).join("")}</div>`:"";
  const lg=o.lg===0?"":`<figcaption>${t(...LG[o.lg||(d.b?"dml":"pick")])}</figcaption>`;
  const err=d.e?`<div class="er"><b>${t("رسالة MySQL","MySQL says")}</b><code>${sx(d.e)}</code></div>`:"";
  let pic="";
  if(d.b||d.a)pic=`<figure>${d.b?`<div class="ba"><h4>${t("قبل","Before")}</h4>${set(d.b)}</div>`:""}${d.a?`<div class="ba"><h4>${t("بعد","After")}</h4>${set(d.a)}</div>`:""}${d.b?lg:""}</figure>`;
  else if(d.s||d.r)pic=`<figure>${d.s?`<div class="ba"><h4>${t("الجدول","Table")}</h4>${set(d.s)}</div>`:""}${d.r?`<div class="ba"><h4>${t("النتيجة","Result")}</h4>${set([d.r])}</div>`:""}${d.s&&lg?lg:""}</figure>`;
  const head=`<h3>${md(t(...ti))}</h3>`,q=ask?`<div class="rq"><b>${t("المطلوب","Task")}</b><span>${md(t(...ask))}${LANG==="ar"?`<bdi dir="ltr">${md(ask[1])}</bdi>`:""}</span></div>`:"";
  if(o.bad){ // evaluate-and-correct item
    const bd=d.bad||{};
    return `<div class="ex">${head}${q}${sqlPre(o.bad,"no")}<details class="q"><summary>${t("وش الغلط؟ وكيف نصلحه؟","What is wrong, and what is the fix?")}</summary><div class="qa">${bd.e?`<div class="er"><b>${t("رسالة MySQL","MySQL says")}</b><code>${sx(bd.e)}</code></div>`:`<div class="er"><b>${t("ما يطلع خطأ، لكن النتيجة غلط","No error message, but the outcome is wrong")}</b></div>`}<p>${md(t(...o.fix))}</p>${sqlPre(sql,"yes")}${pic}</div></details></div>`}
  if(o.hide){
    return `<div class="ex">${head}${q}<details class="q"><summary>${t("شف الحل","Show the answer")}</summary><div class="qa">${sqlPre(sql)}${lines}${pic}</div></details></div>`}
  return `<div class="ex">${head}${q}${sqlPre(sql)}${lines}${err}${pic}</div>`}
// tables on their own, straight from the sample data
const sqBase=(...n)=>{const d=typeof SQD==="undefined"?{}:SQD;return `<figure><div class="tset">${n.map(x=>sqT(d["base:"+x])).join("")}</div></figure>`};

// the sample tables as one script the student can paste into Workbench
const SETUP=`DROP DATABASE IF EXISTS college;
CREATE DATABASE college;
USE college;

CREATE TABLE DEPARTMENT (
    DEPT_ID    INT         NOT NULL,
    DEPT_NAME  VARCHAR(30) NOT NULL UNIQUE,
    PRIMARY KEY (DEPT_ID)
);
CREATE TABLE STUDENT (
    STU_ID    INT          NOT NULL,
    STU_NAME  VARCHAR(30)  NOT NULL,
    STU_CITY  VARCHAR(20)  DEFAULT 'Yanbu',
    STU_GPA   DECIMAL(3,2) CHECK (STU_GPA BETWEEN 0 AND 5),
    DEPT_ID   INT,
    PRIMARY KEY (STU_ID),
    FOREIGN KEY (DEPT_ID) REFERENCES DEPARTMENT (DEPT_ID)
);
CREATE TABLE COURSE (
    CRS_ID      CHAR(6)     NOT NULL,
    CRS_NAME    VARCHAR(30) NOT NULL,
    CRS_CREDIT  INT,
    PRIMARY KEY (CRS_ID)
);
CREATE TABLE ENROLL (
    STU_ID  INT     NOT NULL,
    CRS_ID  CHAR(6) NOT NULL,
    GRADE   INT,
    PRIMARY KEY (STU_ID, CRS_ID),
    FOREIGN KEY (STU_ID) REFERENCES STUDENT (STU_ID),
    FOREIGN KEY (CRS_ID) REFERENCES COURSE (CRS_ID)
);

INSERT INTO DEPARTMENT VALUES
    (10, 'CS'), (20, 'MIS'), (30, 'Business');
INSERT INTO STUDENT VALUES
    (101, 'Sara', 'Yanbu', 4.50, 10),
    (102, 'Omar', 'Jeddah', 3.20, 10),
    (103, 'Lina', 'Yanbu', 3.80, 20),
    (104, 'Khalid', 'Madinah', 2.90, 20),
    (105, 'Huda', 'Jeddah', 4.10, NULL);
INSERT INTO COURSE VALUES
    ('CS203', 'Programming', 4),
    ('CS311', 'Databases', 3),
    ('NET363', 'Networks', 3);
INSERT INTO ENROLL VALUES
    (101, 'CS203', 88), (101, 'CS311', 95),
    (102, 'CS311', 70), (103, 'CS203', 82),
    (104, 'CS311', NULL);`;
document.addEventListener("click",e=>{const b=e.target.closest("[data-copy]");if(b)navigator.clipboard.writeText(SETUP).then(()=>b.textContent=t("✓ انتسخ","✓ Copied"),()=>b.textContent=t("ما انتسخ، حدد الكود وانسخه","Copy failed; select the code instead"))});

const SQ=[
{ar:"ابدأ من هنا: الجداول وطريقة الكتابة",en:"Start here: the tables and how to write",da:"جداول الأمثلة، وكيف تعرف أي أمر تستخدم، وقواعد الكتابة.",de:"The sample tables, how to choose the command, and the writing rules.",b:()=>[
h("جداول الأمثلة","The sample tables"),
p("كل الأمثلة على أربعة جداول صغيرة. احفظ شكلها، وبيصير فهم أي كود أسهل. كل مثال يبدأ من نفس هذي البيانات من جديد.","Every example uses four small tables. Learn their shape and any code becomes easier to read. Each example starts again from this same data."),
sqBase("DEPARTMENT","STUDENT","COURSE","ENROLL"),
fig(erd([{id:"D",n:"DEPARTMENT",x:10,y:20,a:["*DEPT_ID","DEPT_NAME"]},{id:"S",n:"STUDENT",x:260,y:10,a:["*STU_ID","STU_NAME","STU_CITY","STU_GPA","#DEPT_ID"]},{id:"E",n:"ENROLL",x:260,y:200,a:["*#STU_ID","*#CRS_ID","GRADE"]},{id:"C",n:"COURSE",x:10,y:200,a:["*CRS_ID","CRS_NAME","CRS_CREDIT"]}],
 [{a:"D",b:"S",l:"has",ca:"01",cb:"0N"},{a:"S",b:"E",l:"takes",ca:"11",cb:"0N",sa:"b",sb:"t"},{a:"C",b:"E",l:"is taken in",ca:"11",cb:"0N"}]),
 "القسم له طلاب كثير (1:M)، فالـ FK في STUDENT. والطالب يأخذ مواد كثير والمادة فيها طلاب كثير (M:N)، فاحتجنا جدول وسيط: ENROLL.","A department has many students (1:M), so the FK sits in STUDENT. A student takes many courses and a course has many students (M:N), so we need a bridge table: ENROLL."),
`<details class="q"><summary>${t("تبي تجرب بنفسك؟ كود الجداول جاهز لـ Workbench","Want to try it? A ready script for Workbench")}</summary><div class="qa">${p("انسخه والصقه في Workbench واضغط البرق. ولو خربت البيانات وانت تجرب، شغله مرة ثانية وترجع مثل ما كانت. **انتبه:** يحذف أي قاعدة عندك اسمها `college` وينشئها من جديد.","Copy it into Workbench and click the lightning icon. If you spoil the data while practicing, run it again to reset. **Careful:** it deletes any database you have named `college` and creates it again.")}<button type="button" class="btn" data-copy>${t("انسخ الكود","Copy the code")}</button>${sqlPre(SETUP)}</div></details>`,
h("كيف تعرف أي أمر تستخدم؟","Which command do I need?"),
p("اسأل نفسك أول شيء: السؤال عن **شكل الجدول** (أعمدة وقيود) ولا عن **الصفوف** اللي داخله؟","Ask first: is the question about the **structure** (columns, constraints) or about the **rows** inside?"),
cmp([["كلمة السؤال","The question says"],["الأمر","Command"],["النوع","Type"],["يغير وش؟","What it touches"]],[
[["أنشئ جدول","Create a table"],"`CREATE TABLE`","DDL",["الهيكل","Structure"]],
[["أضف / عدّل / احذف **عمود**","Add / change / remove a **column**"],"`ALTER TABLE`","DDL",["الهيكل","Structure"]],
[["احذف **الجدول** كامل","Remove the **whole table**"],"`DROP TABLE`","DDL",["الهيكل والبيانات","Structure and data"]],
[["أضف **صف** أو سجل","Add a **row** or record"],"`INSERT INTO`","DML",["الصفوف","Rows"]],
[["غيّر **قيمة**","Change a **value**"],"`UPDATE … SET`","DML",["الصفوف","Rows"]],
[["احذف **صف**","Remove a **row**"],"`DELETE FROM`","DML",["الصفوف","Rows"]],
[["اعرض / أوجد / احسب","Show / find / calculate"],"`SELECT`","DML",["ولا شيء، قراءة بس","Nothing, it only reads"]]]),
note("exam","أشهر لخبطة: `ALTER` للأعمدة و `UPDATE` للقيم. و `DROP` يحذف الجدول نفسه، و `DELETE` يحذف صفوف والجدول يبقى.","The most common mix-up: `ALTER` is for columns, `UPDATE` is for values. `DROP` removes the table itself; `DELETE` removes rows and the table stays."),
note("tip","المحاضرة الثانية تسمي DML لغة Data **Management**، وسلايد اللاب يسميها Data **Manipulation**. نفس اللغة ونفس الأوامر.","Lecture 2 calls DML Data **Management** Language and the lab slides call it Data **Manipulation** Language. Same language, same commands."),
h("قواعد الكتابة","Writing rules"),
ul(["كل أمر ينتهي بفاصلة منقوطة `;`","Every statement ends with a semicolon `;`"],
["النص والتاريخ بين علامتين: `'Yanbu'` و `'2026-12-28'`. والأرقام بدون علامات: `3.50`","Text and dates go in single quotes: `'Yanbu'`, `'2026-12-28'`. Numbers do not: `3.50`"],
["التاريخ ترتيبه: سنة-شهر-يوم.","Dates are written year-month-day."],
["بين الأعمدة فاصلة، وبعد آخر عمود ما فيه فاصلة.","Put a comma between columns, and none after the last one."],
["`NULL` يعني ما فيه قيمة، وينكتب بدون علامات، ونقارنه بـ `IS NULL` مو `= NULL`","`NULL` means no value. Write it without quotes and test it with `IS NULL`, not `= NULL`"]),
h("في MySQL Workbench","In MySQL Workbench"),
ol(["حدد قاعدة البيانات أول: `USE college;`","Choose the database first: `USE college;`"],
["حط المؤشر على الأمر واضغط `Ctrl + Enter` عشان يتنفذ لحاله، أو اضغط البرق عشان يتنفذ كل المكتوب.","Put the cursor on a statement and press `Ctrl + Enter` to run it alone, or click the lightning icon to run everything."],
["النتيجة تطلع تحت في **Result Grid**، والأخطاء في **Output**.","Results appear below in the **Result Grid** and errors in **Output**."],
["لو الجدول الجديد ما طلع في القائمة، حدّث **SCHEMAS**.","If a new table does not show, refresh **SCHEMAS**."],
["لو طلع خطأ 1175 مع `UPDATE` أو `DELETE`، هذا وضع Safe Updates: يبغاك تحدد الصف بالـ primary key داخل `WHERE`.","Error 1175 on `UPDATE` or `DELETE` is Safe Updates mode: it wants the primary key in your `WHERE`."])]},

{ar:"DDL: بناء الجداول وتعديلها",en:"DDL: build and change tables",da:"CREATE و ALTER و DROP، مع القيود والمفاتيح.",de:"CREATE, ALTER and DROP, with constraints and keys.",b:()=>[
h("أنواع البيانات","Data types"),
cmp([["النوع","Type"],["متى تستخدمه؟","Use it for"],["مثال","Example"]],[
["`INT`",["رقم صحيح","A whole number"],"`101`"],
["`DECIMAL(3,2)`",["رقم بفاصلة: 3 خانات كلها، منها 2 بعد الفاصلة","A decimal: 3 digits in total, 2 after the point"],"`4.50`"],
["`VARCHAR(30)`",["نص طوله متغير، لين 30 حرف","Text of varying length, up to 30"],"`'Sara'`"],
["`CHAR(1)`",["نص طوله ثابت","Text of fixed length"],"`'F'`"],
["`DATE`",["تاريخ","A date"],"`'2026-12-28'`"]]),
note("tip","رقم الجوال خزنه `VARCHAR` مو `INT`، لأن الصفر اللي في البداية ينحذف مع الأرقام.","Store a phone number as `VARCHAR`, not `INT`, because a number loses its leading zero."),
h("القيود (Constraints)","Constraints"),
cmp([["القيد","Constraint"],["وش يضمن؟","What it guarantees"]],[
["`PRIMARY KEY`",["يميز كل صف: ما يتكرر وما يكون `NULL`. واحد بس لكل جدول.","Identifies each row: unique and never `NULL`. Only one per table."]],
["`FOREIGN KEY`",["قيمته لازم تكون موجودة في الجدول الثاني، أو `NULL`.","The value must exist in the other table, or be `NULL`."]],
["`NOT NULL`",["ممنوع يكون فاضي.","The column cannot be empty."]],
["`UNIQUE`",["ما يتكرر. ممكن أكثر من واحد في الجدول.","No repeated values. A table can have several."]],
["`CHECK`",["القيمة لازم تحقق شرط.","The value must meet a condition."]],
["`DEFAULT`",["قيمة تنحط لحالها لو ما كتبت شيء.","A value filled in when you give none."]],
["`AUTO_INCREMENT`",["يرقّم لحاله: 1، 2، 3… (خاصية مو قيد، وتجي مع المفتاح)","Numbers rows by itself: 1, 2, 3… (an attribute rather than a constraint, used on the key)"]]]),
X("ddl-create",["1. CREATE TABLE: جدول بسيط","1. CREATE TABLE: a simple table"],["أنشئ قاعدة بيانات فيها جدول الأقسام: رقم القسم مفتاح، واسمه إجباري وما يتكرر.","Create a database with a department table. The number is the key; the name is required and unique."],
`CREATE DATABASE college;
USE college;

CREATE TABLE DEPARTMENT (
    DEPT_ID    INT         NOT NULL,
    DEPT_NAME  VARCHAR(30) NOT NULL UNIQUE,
    PRIMARY KEY (DEPT_ID)
);`,[["DEPT_ID INT NOT NULL","لكل عمود: **الاسم** ثم **النوع** ثم **القيود**.","For each column: **name**, then **type**, then **constraints**."],["PRIMARY KEY (DEPT_ID)","نحدد المفتاح في آخر الجدول. لاحظ ما فيه فاصلة بعده.","Name the key at the end. Note: no comma after it."]],{db:0,desc:["DEPARTMENT"],only:"a"}),
X("ddl-fk",["2. CREATE TABLE مع FOREIGN KEY","2. CREATE TABLE with a FOREIGN KEY"],["أنشئ جدول الطلاب: المعدل بين 0 و 5، والمدينة تلقائيًا Yanbu، وكل طالب يتبع قسم موجود.","Create the student table. GPA is from 0 to 5, city defaults to Yanbu, and each student belongs to an existing department."],
`CREATE TABLE STUDENT (
    STU_ID    INT          NOT NULL,
    STU_NAME  VARCHAR(30)  NOT NULL,
    STU_CITY  VARCHAR(20)  DEFAULT 'Yanbu',
    STU_GPA   DECIMAL(3,2) CHECK (STU_GPA BETWEEN 0 AND 5),
    DEPT_ID   INT,
    PRIMARY KEY (STU_ID),
    FOREIGN KEY (DEPT_ID) REFERENCES DEPARTMENT (DEPT_ID)
);`,[["FOREIGN KEY (DEPT_ID)","العمود اللي في **هذا** الجدول.","The column in **this** table."],["REFERENCES DEPARTMENT (DEPT_ID)","الجدول الثاني وعموده. لازم نفس نوع البيانات.","The other table and its column. The data types must match."]],{pre:"DROP TABLE ENROLL; DROP TABLE STUDENT;",desc:["STUDENT"],only:"a"}),
note("exam","ابدأ بجدول الأب (`DEPARTMENT`) ثم الابن (`STUDENT`)، لأن الـ FK يحتاج جدول موجود. وعند الحذف اعكس: الابن أول.","Create the parent (`DEPARTMENT`) before the child (`STUDENT`), because an FK needs an existing table. When dropping, reverse it: child first."),
X("ddl-bridge",["3. الجدول الوسيط لعلاقة M:N","3. The bridge table for M:N"],["أنشئ جدول التسجيل: الطالب يسجل المادة مرة وحدة بس.","Create the enrollment table. A student can take each course only once."],
`CREATE TABLE ENROLL (
    STU_ID  INT     NOT NULL,
    CRS_ID  CHAR(6) NOT NULL,
    GRADE   INT,
    PRIMARY KEY (STU_ID, CRS_ID),
    FOREIGN KEY (STU_ID) REFERENCES STUDENT (STU_ID),
    FOREIGN KEY (CRS_ID) REFERENCES COURSE (CRS_ID)
);`,[["PRIMARY KEY (STU_ID, CRS_ID)","مفتاح **مركب**: العمودين مع بعض ما يتكررون.","A **composite** key: the pair cannot repeat."],["FOREIGN KEY …","واحد لكل جدول نربطه.","One for each table we link."]],{pre:"DROP TABLE ENROLL;",desc:["ENROLL"],only:"a"}),
X("ddl-add",["4. ALTER … ADD: إضافة عمود","4. ALTER … ADD: add a column"],["أضف عمود الجوال لجدول الطلاب بعد عمود الاسم.","Add a phone column to STUDENT after the name."],
`ALTER TABLE STUDENT
ADD STU_PHONE VARCHAR(10) AFTER STU_NAME;`,[["ADD STU_PHONE VARCHAR(10)","اسم العمود الجديد ونوعه.","The new column's name and type."],["AFTER STU_NAME","مكانه (اختياري). بدونها ينحط في الآخر.","Its position (optional). Without it the column goes last."]],{t:["STUDENT"]}),
p("العمود الجديد كله `NULL` لأن الصفوف القديمة ما عندها قيمة له. تعبيه بعدين بـ `UPDATE`.","The new column is all `NULL` because existing rows have no value for it. Fill it later with `UPDATE`."),
X("ddl-modify",["5. ALTER … MODIFY: تغيير النوع","5. ALTER … MODIFY: change the type"],["كبّر عمود اسم الطالب إلى 50 حرف.","Enlarge the student name column to 50 characters."],
`ALTER TABLE STUDENT
MODIFY STU_NAME VARCHAR(50) NOT NULL;`,[["MODIFY STU_NAME …","اكتب التعريف **كامل** من جديد، حتى `NOT NULL`، وإلا راح القيد.","Repeat the **whole** definition, including `NOT NULL`, or that constraint is lost."]],{desc:["STUDENT"]}),
X("ddl-rename",["6. RENAME COLUMN: تغيير اسم عمود","6. RENAME COLUMN: rename a column"],["غيّر اسم العمود `STU_CITY` إلى `CITY`.","Rename the column `STU_CITY` to `CITY`."],
`ALTER TABLE STUDENT
RENAME COLUMN STU_CITY TO CITY;`,[["RENAME COLUMN a TO b","يتغير الاسم بس. النوع والبيانات مثل ما هي.","Only the name changes. Type and data stay."]],{t:["STUDENT"]}),
X("ddl-dropcol",["7. ALTER … DROP COLUMN: حذف عمود","7. ALTER … DROP COLUMN: remove a column"],["احذف عمود المدينة من جدول الطلاب.","Remove the city column from STUDENT."],
`ALTER TABLE STUDENT
DROP COLUMN STU_CITY;`,[["DROP COLUMN","يحذف العمود وكل اللي فيه.","Removes the column and everything in it."]],{t:["STUDENT"]}),
X("ddl-rentable",["8. تغيير اسم الجدول، ثم عرض الجداول","8. Rename a table, then list tables"],["غيّر اسم جدول `COURSE` إلى `SUBJECT` ثم اعرض الجداول.","Rename the table `COURSE` to `SUBJECT`, then list the tables."],
`ALTER TABLE COURSE RENAME TO SUBJECT;
SHOW TABLES;`,[["SHOW TABLES","يعرض أسماء جداول القاعدة. على ويندوز تطلع بحروف صغيرة، وهذا طبيعي.","Lists the tables in the database. On Windows the names appear in lowercase, which is normal."],["DESCRIBE STUDENT","لو تبي أعمدة جدول معين وأنواعها.","Use this to see one table's columns and types."]],{q:1}),
X("ddl-constraint",["9. إضافة قيد لجدول موجود","9. Add a constraint to an existing table"],["أضف قيد: ساعات المادة لازم أكثر من صفر.","Add a rule: course credit must be above zero."],
`ALTER TABLE COURSE
ADD CONSTRAINT CHK_CREDIT CHECK (CRS_CREDIT > 0);

INSERT INTO COURSE VALUES ('CS400', 'Security', 0);`,[["ADD CONSTRAINT CHK_CREDIT","نعطي القيد اسم، فيطلع في رسالة الخطأ ونقدر نحذفه بعدين.","Naming the constraint makes errors clear and lets us drop it later."],["INSERT … 0","تجربة تكسر القيد، فـ MySQL يرفضها.","A test that breaks the rule, so MySQL rejects it."]],{err:1}),
X("ddl-drop",["10. DROP TABLE: حذف الجدول كامل","10. DROP TABLE: remove the whole table"],["احذف جدول التسجيل نهائيًا.","Remove the enrollment table permanently."],
`DROP TABLE ENROLL;
SHOW TABLES;`,[["DROP TABLE","راح الجدول وبياناته وما ترجع. الباقي ثلاثة جداول.","The table and its data are gone for good. Three tables remain."]],{q:1})]},

{ar:"DML: إضافة وتعديل وحذف الصفوف",en:"DML: add, change and delete rows",da:"INSERT و UPDATE و DELETE، قبل وبعد.",de:"INSERT, UPDATE and DELETE, before and after.",b:()=>[
h("القوالب الثلاثة","The three patterns"),
sqlPre(`INSERT INTO table (columns) VALUES (values);
UPDATE table SET column = value WHERE condition;
DELETE FROM table WHERE condition;`),
note("exam","قبل أي `UPDATE` أو `DELETE` اسأل: وين الـ `WHERE`؟ بدونها يتأثر **كل** الجدول.","Before any `UPDATE` or `DELETE` ask: where is the `WHERE`? Without it **every** row is affected."),
X("ins-all",["1. INSERT لكل الأعمدة","1. INSERT into all columns"],["أضف الطالبة Noura رقمها 106، من Yanbu، معدلها 3.60، قسم 10.","Add student Noura, number 106, from Yanbu, GPA 3.60, department 10."],
`INSERT INTO STUDENT
VALUES (106, 'Noura', 'Yanbu', 3.60, 10);`,[["VALUES (…)","بنفس **ترتيب** أعمدة الجدول وبنفس **عددها**.","In the same **order** and **number** as the table's columns."]],{t:["STUDENT"]}),
X("ins-some",["2. INSERT لأعمدة محددة","2. INSERT into chosen columns"],["أضف الطالب Ziad رقمه 107 بدون ما تعرف باقي بياناته.","Add student Ziad, number 107, when the other details are unknown."],
`INSERT INTO STUDENT (STU_ID, STU_NAME)
VALUES (107, 'Ziad');`,[["(STU_ID, STU_NAME)","تكتب بس الأعمدة اللي عندك قيمها.","List only the columns you have values for."],["STU_CITY","ما كتبناها فأخذت الـ `DEFAULT`. والباقي صار `NULL`.","Not given, so it took its `DEFAULT`. The rest became `NULL`."]],{t:["STUDENT"]}),
X("ins-many",["3. INSERT لأكثر من صف","3. INSERT several rows"],["أضف مادتين بأمر واحد.","Add two courses in one statement."],
`INSERT INTO COURSE VALUES
    ('CS480', 'Data Mining', 3),
    ('CS351', 'Networks Lab', 1);`,[["(…), (…);","كل صف بين قوسين، وبينهم فاصلة.","One pair of brackets per row, separated by commas."]],{t:["COURSE"]}),
X("ins-fk",["4. INSERT ينرفض بسبب الـ FK","4. INSERT rejected by the FK"],["جرب تضيف طالب في قسم رقمه 99 (غير موجود).","Try to add a student to department 99, which does not exist."],
`INSERT INTO STUDENT
VALUES (108, 'Adel', 'Jeddah', 3.00, 99);`,[["99","ما فيه قسم بهذا الرقم. هذي **Referential integrity**: الـ FK لازم يطابق PK موجود أو يكون `NULL`.","There is no such department. This is **referential integrity**: an FK must match an existing PK or be `NULL`."]],{err:1}),
X("ins-pk",["5. INSERT ينرفض بسبب الـ PK","5. INSERT rejected by the PK"],["جرب تضيف طالب برقم 101 الموجود من قبل.","Try to add a student with number 101, already in use."],
`INSERT INTO STUDENT
VALUES (101, 'Adel', 'Jeddah', 3.00, 10);`,[["101","مكرر. هذي **Entity integrity**: المفتاح ما يتكرر وما يكون `NULL`.","A duplicate. This is **entity integrity**: a key is unique and never `NULL`."]],{err:1}),
X("upd-one",["6. UPDATE لصف واحد","6. UPDATE one row"],["الطالب 102 انتقل إلى Yanbu وصار معدله 3.40.","Student 102 moved to Yanbu and now has GPA 3.40."],
`UPDATE STUDENT
SET STU_CITY = 'Yanbu', STU_GPA = 3.40
WHERE STU_ID = 102;`,[["SET a = …, b = …","أكثر من عمود؟ افصل بينهم بفاصلة، مو `AND`.","Several columns? Separate them with commas, not `AND`."],["WHERE STU_ID = 102","يحدد الصف. والأفضل دايم بالـ PK.","Picks the row. The PK is the safest choice."]],{t:["STUDENT"]}),
X("upd-many",["7. UPDATE بشرط وحساب","7. UPDATE with a condition and a calculation"],["زِد 5 درجات لكل المسجلين في CS311.","Add 5 marks for everyone in CS311."],
`UPDATE ENROLL
SET GRADE = GRADE + 5
WHERE CRS_ID = 'CS311';`,[["GRADE = GRADE + 5","الجديد = القديم + 5.","New value = old value + 5."],["NULL + 5","الطالب 104 ما عنده درجة، فبقت `NULL`. أي حساب مع `NULL` نتيجته `NULL`.","Student 104 has no grade, so it stays `NULL`. Any arithmetic with `NULL` gives `NULL`."]],{t:["ENROLL"]}),
X("upd-replace",["8. UPDATE مع REPLACE لتبديل نص","8. UPDATE with REPLACE to swap text"],["بدّل كلمة Yanbu بـ Yanbu Industrial في مدن الطلاب.","Replace Yanbu with Yanbu Industrial in student cities."],
`UPDATE STUDENT
SET STU_CITY = REPLACE(STU_CITY, 'Yanbu', 'Yanbu Industrial')
WHERE STU_CITY = 'Yanbu';`,[["REPLACE(column, old, new)","العمود، ثم النص القديم، ثم الجديد.","The column, the old text, then the new text."]],{t:["STUDENT"]}),
X("upd-nowhere",["9. UPDATE بدون WHERE (غلطة خطيرة)","9. UPDATE without WHERE (dangerous)"],["شف وش يصير لو نسيت `WHERE`.","See what happens if you forget `WHERE`."],
`UPDATE STUDENT
SET STU_CITY = 'Riyadh';`,[["WHERE ?","ما فيه شرط، فتغيرت مدينة **كل** الطلاب.","No condition, so **every** student's city changed."]],{t:["STUDENT"]}),
X("del-one",["10. DELETE لصف واحد","10. DELETE one row"],["احذف الطالبة رقم 105.","Delete student number 105."],
`DELETE FROM STUDENT
WHERE STU_ID = 105;`,[["DELETE FROM","يحذف الصف كامل، فما تكتب أسماء أعمدة ولا `*`.","Removes the whole row, so you write no column names and no `*`."]],{t:["STUDENT"]}),
X("del-cond",["11. DELETE بشرط","11. DELETE by condition"],["احذف التسجيلات اللي ما لها درجة، أو درجتها أقل من 75.","Delete enrollments that have no grade or a grade below 75."],
`DELETE FROM ENROLL
WHERE GRADE IS NULL OR GRADE < 75;`,[["IS NULL OR …","`GRADE &lt; 75` لحالها ما تمسك الـ `NULL`، فلازم نذكره.","`GRADE &lt; 75` alone does not catch `NULL`, so we test for it."]],{t:["ENROLL"]}),
X("del-parent",["12. حذف الأب وله أبناء","12. Delete a parent that has children"],["جرب تحذف قسم CS (رقم 10) وفيه طلاب.","Try to delete the CS department (10), which has students."],
`DELETE FROM DEPARTMENT
WHERE DEPT_ID = 10;`,[["DEPT_ID = 10","فيه طلاب يشيرون له، فـ MySQL يرفض. هذا السلوك الافتراضي: `RESTRICT`.","Students point to it, so MySQL refuses. This is the default: `RESTRICT`."]],{err:1}),
h("وش يصير للأبناء لو حذفت الأب؟","What happens to the children when the parent goes?"),
p("تحدد هذا وقت إنشاء الـ FK بـ `ON DELETE`. نفس الأمر، `DELETE` للقسم 10، ونتيجتين مختلفة (على فرض ما فيه جدول ENROLL):","You decide this with `ON DELETE` when creating the FK. The same `DELETE` of department 10 gives two different outcomes (assuming there is no ENROLL table):"),
X("del-cascade",["13. ON DELETE CASCADE: ينحذفون معه","13. ON DELETE CASCADE: they go too"],null,
`-- in STUDENT:
-- FOREIGN KEY (DEPT_ID) REFERENCES DEPARTMENT (DEPT_ID)
--     ON DELETE CASCADE
DELETE FROM DEPARTMENT WHERE DEPT_ID = 10;`,[["CASCADE","انحذف القسم ومعه طلابه.","The department went, and its students with it."]],{pre:"DROP TABLE ENROLL; ALTER TABLE STUDENT DROP FOREIGN KEY FK_STU_DEPT; ALTER TABLE STUDENT ADD FOREIGN KEY (DEPT_ID) REFERENCES DEPARTMENT (DEPT_ID) ON DELETE CASCADE;",t:["DEPARTMENT","STUDENT"]}),
X("del-setnull",["14. ON DELETE SET NULL: يبقون بدون قسم","14. ON DELETE SET NULL: they stay, unlinked"],null,
`-- in STUDENT:
-- FOREIGN KEY (DEPT_ID) REFERENCES DEPARTMENT (DEPT_ID)
--     ON DELETE SET NULL
DELETE FROM DEPARTMENT WHERE DEPT_ID = 10;`,[["SET NULL","الطلاب باقين، بس صار قسمهم `NULL`.","The students remain, with a `NULL` department."]],{pre:"DROP TABLE ENROLL; ALTER TABLE STUDENT DROP FOREIGN KEY FK_STU_DEPT; ALTER TABLE STUDENT ADD FOREIGN KEY (DEPT_ID) REFERENCES DEPARTMENT (DEPT_ID) ON DELETE SET NULL;",t:["DEPARTMENT","STUDENT"]}),
note("tip","`ON UPDATE CASCADE` نفس الفكرة: لو تغير رقم القسم في الأب، يتغير عند طلابه لحاله.","`ON UPDATE CASCADE` is the same idea: if the department number changes in the parent, it changes in the students too.")]},

{ar:"SELECT: الاستعلام من جدول واحد",en:"SELECT: query one table",da:"WHERE و LIKE و BETWEEN و IN و DISTINCT و ORDER BY.",de:"WHERE, LIKE, BETWEEN, IN, DISTINCT and ORDER BY.",b:()=>[
h("الفكرة","The idea"),
p("كل استعلام يجاوب على أسئلة بسيطة، وبهذا الترتيب تكتبه:","A query answers simple questions. Write it in this order:"),
cmp([["تكتب","You write"],["السؤال","Question it answers"]],[
["`SELECT`",["أي أعمدة أبي أشوف؟","Which columns do I want to see?"]],
["`FROM`",["من أي جدول؟","From which table?"]],
["`WHERE`",["أي صفوف؟","Which rows?"]],
["`ORDER BY`",["بأي ترتيب؟","In what order?"]]]),
note("exam","اربطها بالمحاضرة الثالثة: `WHERE` هي عملية SELECT في الجبر العلائقي (**صفوف**)، وقائمة الأعمدة بعد `SELECT` هي PROJECT (**أعمدة**).","Link it to Lecture 3: `WHERE` is the algebra's SELECT (**rows**), and the column list after `SELECT` is PROJECT (**columns**)."),
X("sel-all",["1. كل الأعمدة وكل الصفوف","1. All columns, all rows"],["اعرض كل بيانات المواد.","Show all course data."],`SELECT * FROM COURSE;`,[["*","كل الأعمدة.","Every column."]],{src:{COURSE:["1"]}}),
X("sel-cols",["2. أعمدة محددة","2. Chosen columns"],["اعرض أسماء الطلاب ومعدلاتهم.","Show student names and GPAs."],`SELECT STU_NAME, STU_GPA
FROM STUDENT;`,[["STU_NAME, STU_GPA","الأعمدة تطلع بنفس الترتيب اللي كتبته.","Columns appear in the order you write them."]],{src:{STUDENT:["1",["STU_NAME","STU_GPA"]]}}),
X("sel-where",["3. WHERE: صفوف بشرط","3. WHERE: rows that meet a condition"],["اعرض أسماء ومعدلات الطلاب اللي معدلهم 3.80 أو أكثر.","Show the name and GPA of students with a GPA of 3.80 or more."],`SELECT STU_NAME, STU_GPA
FROM STUDENT
WHERE STU_GPA >= 3.80;`,[["WHERE STU_GPA >= 3.80","يفحص كل صف لحاله، ويبقي اللي يحقق الشرط.","Checks each row and keeps those that pass."]],{src:{STUDENT:["STU_GPA>=3.8",["STU_NAME","STU_GPA"]]}}),
cmp([["العلامة","Operator"],["المعنى","Meaning"]],[["`=`",["يساوي","equal to"]],["`&lt;&gt;` , `!=`",["لا يساوي","not equal to"]],["`&gt;` , `&lt;`",["أكبر من، أصغر من","greater than, less than"]],["`&gt;=`",["على الأقل (أكبر أو يساوي)","at least"]],["`&lt;=`",["على الأكثر (أصغر أو يساوي)","at most"]]]),
X("sel-and",["4. AND: الشرطين مع بعض","4. AND: both conditions"],["اعرض طلاب Yanbu اللي معدلهم فوق 4.","Show students from Yanbu with a GPA above 4."],`SELECT *
FROM STUDENT
WHERE STU_CITY = 'Yanbu' AND STU_GPA > 4;`,[["AND","لازم **الاثنين** صح.","**Both** must be true."]],{src:{STUDENT:["STU_CITY='Yanbu' AND STU_GPA>4"]}}),
X("sel-or",["5. OR: واحد منهم يكفي","5. OR: either one is enough"],["اعرض الطلاب اللي من Yanbu أو معدلهم فوق 4.","Show students who are from Yanbu or have a GPA above 4."],`SELECT *
FROM STUDENT
WHERE STU_CITY = 'Yanbu' OR STU_GPA > 4;`,[["OR","يكفي **واحد** صح. قارن النتيجة مع المثال اللي قبله.","**One** is enough. Compare with the previous result."]],{src:{STUDENT:["STU_CITY='Yanbu' OR STU_GPA>4"]}}),
X("sel-paren",["6. AND مع OR: لا تنس الأقواس","6. AND with OR: use brackets"],["اعرض طلاب Yanbu أو Jeddah اللي معدلهم فوق 4.","Show students from Yanbu or Jeddah with a GPA above 4."],`SELECT STU_NAME, STU_CITY, STU_GPA
FROM STUDENT
WHERE (STU_CITY = 'Yanbu' OR STU_CITY = 'Jeddah')
  AND STU_GPA > 4;`,[["( … OR … ) AND …","`AND` تتنفذ قبل `OR`. بدون الأقواس بيدخل كل طلاب Yanbu مهما كان معدلهم.","`AND` runs before `OR`. Without brackets every Yanbu student gets in, whatever the GPA."]],{src:{STUDENT:["STU_CITY IN ('Yanbu','Jeddah') AND STU_GPA>4",["STU_NAME","STU_CITY","STU_GPA"]]}}),
X("sel-between",["7. BETWEEN: من … إلى","7. BETWEEN: a range"],["اعرض الطلاب اللي معدلهم من 3.20 إلى 4.10.","Show students with a GPA from 3.20 to 4.10."],`SELECT STU_NAME, STU_GPA
FROM STUDENT
WHERE STU_GPA BETWEEN 3.20 AND 4.10;`,[["BETWEEN 3.20 AND 4.10","الطرفين **داخلين**: 3.20 و 4.10 طلعوا.","Both ends are **included**: 3.20 and 4.10 appear."]],{src:{STUDENT:["STU_GPA BETWEEN 3.2 AND 4.1",["STU_NAME","STU_GPA"]]}}),
X("sel-in",["8. IN: من قائمة","8. IN: a list of values"],["اعرض طلاب Jeddah و Madinah.","Show students from Jeddah and Madinah."],`SELECT STU_NAME, STU_CITY
FROM STUDENT
WHERE STU_CITY IN ('Jeddah', 'Madinah');`,[["IN (…)","اختصار لـ `OR` كثيرة. والعكس `NOT IN`.","Short for many `OR`s. The opposite is `NOT IN`."]],{src:{STUDENT:["STU_CITY IN ('Jeddah','Madinah')",["STU_NAME","STU_CITY"]]}}),
X("sel-like",["9. LIKE: بحث بنمط","9. LIKE: match a pattern"],["اعرض الطلاب اللي ثاني حرف في اسمهم a.","Show students whose name has a as its second letter."],`SELECT STU_NAME
FROM STUDENT
WHERE STU_NAME LIKE '_a%';`,[["_","حرف **واحد** بالضبط.","Exactly **one** character."],["%","أي عدد من الحروف، حتى صفر.","Any number of characters, even none."]],{src:{STUDENT:["STU_NAME LIKE '_a%'",["STU_NAME"]]}}),
cmp([["النمط","Pattern"],["المعنى","Meaning"]],[["`'S%'`",["يبدأ بـ S","starts with S"]],["`'%a'`",["ينتهي بـ a","ends with a"]],["`'%al%'`",["فيه al في أي مكان","contains al anywhere"]],["`'__e%'`",["ثالث حرف e (شرطتين تحت)","third letter is e (two underscores)"]],["`NOT LIKE 'S%'`",["ما يبدأ بـ S","does not start with S"]]]),
X("sel-null",["10. IS NULL: القيم الفاضية","10. IS NULL: missing values"],["اعرض الطلاب اللي ما لهم قسم.","Show students with no department."],`SELECT STU_ID, STU_NAME
FROM STUDENT
WHERE DEPT_ID IS NULL;`,[["IS NULL","والعكس `IS NOT NULL`. لا تكتب `= NULL`، ما ترجع شيء.","The opposite is `IS NOT NULL`. Never write `= NULL`: it returns nothing."]],{src:{STUDENT:["DEPT_ID IS NULL",["STU_ID","STU_NAME"]]}}),
X("sel-distinct",["11. DISTINCT: بدون تكرار","11. DISTINCT: no duplicates"],["اعرض مدن الطلاب بدون تكرار.","List the student cities without repeats."],`SELECT DISTINCT STU_CITY
FROM STUDENT;`,[["DISTINCT","خمس صفوف صارت ثلاث مدن.","Five rows became three cities."]],{src:{STUDENT:["1",["STU_CITY"]]}}),
X("sel-order",["12. ORDER BY: الترتيب","12. ORDER BY: sorting"],["اعرض الأسماء والمعدلات من الأعلى للأقل.","Show names and GPAs from highest to lowest."],`SELECT STU_NAME, STU_GPA
FROM STUDENT
ORDER BY STU_GPA DESC;`,[["DESC","تنازلي: من الكبير للصغير.","Descending: high to low."],["ASC","تصاعدي، وهو الافتراضي لو ما كتبت شيء.","Ascending, and the default if you write nothing."]],{src:{STUDENT:["1",["STU_NAME","STU_GPA"]]}}),
X("sel-order2",["13. الترتيب بعمودين","13. Sort by two columns"],["رتب الطلاب بالمدينة أبجديًا، وداخل كل مدينة بالمعدل من الأعلى.","Sort students by city A to Z, and within each city by highest GPA."],`SELECT STU_CITY, STU_NAME, STU_GPA
FROM STUDENT
ORDER BY STU_CITY ASC, STU_GPA DESC;`,[["a ASC, b DESC","الثاني يشتغل بس لما يتساوى الأول.","The second is used only when the first is equal."]],{src:{STUDENT:["1",["STU_NAME","STU_CITY","STU_GPA"]]}}),
X("sel-as",["14. AS: حساب واسم جديد","14. AS: calculate and rename"],["اعرض المعدل من 100 باسم `PERCENTAGE`.","Show the GPA out of 100, named `PERCENTAGE`."],`SELECT STU_NAME, STU_GPA * 20 AS PERCENTAGE
FROM STUDENT;`,[["STU_GPA * 20","حساب يطلع في النتيجة بس، والجدول ما يتغير.","A calculation shown in the result only. The table does not change."],["AS PERCENTAGE","اسم مؤقت للعمود (alias).","A temporary column name (alias)."]],{src:{STUDENT:["1",["STU_NAME","STU_GPA"]]}})]},

{ar:"الدوال التجميعية و GROUP BY",en:"Aggregates and GROUP BY",da:"COUNT و SUM و AVG و MIN و MAX، والتجميع و HAVING.",de:"COUNT, SUM, AVG, MIN and MAX, grouping and HAVING.",b:()=>[
h("الفكرة","The idea"),
p("الدالة التجميعية تأخذ **عدة صفوف** وترجع **قيمة وحدة**.","An aggregate function takes **many rows** and returns **one value**."),
cmp([["السؤال يقول","The question says"],["الدالة","Function"]],[[["كم عدد؟","How many?"],"`COUNT`"],[["المجموع","Total"],"`SUM`"],[["المتوسط","Average"],"`AVG`"],[["الأقل","Lowest"],"`MIN`"],[["الأعلى","Highest"],"`MAX`"]]),
X("agg-all",["1. الدوال الخمس مرة وحدة","1. All five functions"],["احسب عدد الدرجات ومجموعها ومتوسطها وأقلها وأعلاها.","Find the count, total, average, lowest and highest grade."],`SELECT COUNT(GRADE) AS CNT, SUM(GRADE) AS TOTAL,
       AVG(GRADE) AS AVERAGE,
       MIN(GRADE) AS LOWEST, MAX(GRADE) AS HIGHEST
FROM ENROLL;`,[["AVG(GRADE)","335 ÷ 4 وليس ÷ 5: الدوال **تتجاهل NULL**.","335 ÷ 4, not ÷ 5: aggregates **ignore NULL**."]],{src:{ENROLL:["GRADE IS NOT NULL",["GRADE"]]}}),
X("agg-count",["2. ثلاثة أشكال لـ COUNT","2. Three forms of COUNT"],["كم تسجيل؟ وكم درجة مرصودة؟ وكم مادة مختلفة؟","How many enrollments, recorded grades and different courses?"],`SELECT COUNT(*) AS ALL_ROWS,
       COUNT(GRADE) AS WITH_GRADE,
       COUNT(DISTINCT CRS_ID) AS COURSES
FROM ENROLL;`,[["COUNT(*)","يعد كل الصفوف حتى اللي فيها `NULL`.","Counts every row, `NULL` or not."],["COUNT(GRADE)","يعد اللي لها قيمة بس.","Counts only rows with a value."],["COUNT(DISTINCT …)","يعد القيم المختلفة.","Counts different values."]],{src:{ENROLL:["1"]},lg:0}),
X("agg-where",["3. دالة مع WHERE","3. An aggregate with WHERE"],["كم متوسط درجات مادة CS203؟","What is the average grade in CS203?"],`SELECT AVG(GRADE) AS AVG_GRADE
FROM ENROLL
WHERE CRS_ID = 'CS203';`,[["WHERE","يصفي الصفوف **أول**، ثم تنحسب الدالة على الباقي.","Filters rows **first**; the function runs on what is left."]],{src:{ENROLL:["CRS_ID='CS203'",["GRADE"]]}}),
X("grp-1",["4. GROUP BY: قيمة لكل مجموعة","4. GROUP BY: one value per group"],["كم عدد الطلاب في كل مدينة؟","How many students are in each city?"],`SELECT STU_CITY, COUNT(*) AS STUDENTS
FROM STUDENT
GROUP BY STU_CITY;`,[["GROUP BY STU_CITY","يجمع الصفوف المتشابهة، وكل مجموعة تصير صف واحد.","Collects matching rows; each group becomes one row."]],{grp:["STUDENT","STU_CITY"],lg:"grp"}),
note("exam","كلمة **لكل / each / per** في السؤال معناها `GROUP BY`، والعمود اللي بعدها هو اللي تجمع عليه.","**Each** or **per** in a question means `GROUP BY`, and the word after it is the column you group on."),
note("exam","القاعدة الذهبية: أي عمود في `SELECT` لازم يكون في `GROUP BY` أو داخل دالة.","Golden rule: every column in `SELECT` must be in `GROUP BY` or inside an aggregate function."),
X("grp-2",["5. GROUP BY مع متوسط","5. GROUP BY with an average"],["اعرض متوسط الدرجات وأعلى درجة لكل مادة.","Show the average and highest grade for each course."],`SELECT CRS_ID, AVG(GRADE) AS AVG_GRADE,
       MAX(GRADE) AS TOP_GRADE
FROM ENROLL
GROUP BY CRS_ID;`,[["GROUP BY CRS_ID","الحساب يصير داخل كل مادة لحالها.","The calculation runs inside each course separately."]],{grp:["ENROLL","CRS_ID"],lg:"grp"}),
X("hav-1",["6. HAVING: شرط على المجموعة","6. HAVING: a condition on groups"],["اعرض المدن اللي فيها طالبين أو أكثر.","Show cities with two or more students."],`SELECT STU_CITY, COUNT(*) AS STUDENTS
FROM STUDENT
GROUP BY STU_CITY
HAVING COUNT(*) >= 2;`,[["HAVING COUNT(*) >= 2","تجي **بعد** `GROUP BY`. طاحت Madinah لأن فيها طالب واحد.","Comes **after** `GROUP BY`. Madinah drops out with one student."]],{grp:["STUDENT","STU_CITY"],lg:"grp"}),
cmp([["","" ],"`WHERE`","`HAVING`"],[[["تصفي وش؟","Filters"],["الصفوف","rows"],["المجموعات","groups"]],[["متى؟","When"],["قبل التجميع","before grouping"],["بعد التجميع","after grouping"]],[["تقبل COUNT و AVG…؟","Accepts COUNT, AVG…?"],["لا","no"],["نعم","yes"]]]),
h("استعلام كامل خطوة خطوة","A full query, step by step"),
p("**المطلوب:** لكل مدينة، احسب عدد الطلاب اللي معدلهم 3 أو أكثر، واعرض المدن اللي فيها اثنين أو أكثر، بترتيب المدينة أبجديًا.","**Task:** for each city, count the students with a GPA of 3 or more. Show cities with two or more, sorted by city."),
X("step-full",["7. الكود كامل","7. The full code"],null,`SELECT STU_CITY, COUNT(*) AS STUDENTS
FROM STUDENT
WHERE STU_GPA >= 3
GROUP BY STU_CITY
HAVING COUNT(*) >= 2
ORDER BY STU_CITY;`,[],{q:1}),
X("step-1",["خطوة 1: FROM ثم WHERE","Step 1: FROM, then WHERE"],null,`SELECT STU_NAME, STU_CITY, STU_GPA
FROM STUDENT
WHERE STU_GPA >= 3;`,[["WHERE","طلع Khalid لأن معدله 2.90.","Khalid is removed: the GPA is 2.90."]],{src:{STUDENT:["STU_GPA>=3",["STU_NAME","STU_CITY","STU_GPA"]]}}),
X("step-2",["خطوة 2: GROUP BY ثم HAVING","Step 2: GROUP BY, then HAVING"],null,`SELECT STU_CITY, COUNT(*) AS STUDENTS
FROM STUDENT
WHERE STU_GPA >= 3
GROUP BY STU_CITY
HAVING COUNT(*) >= 2;`,[["GROUP BY + HAVING","الأربعة الباقين صاروا مجموعتين، وكل وحدة فيها 2 فبقت.","The four left form two groups of 2, so both stay."]],{grp:["STUDENT","STU_CITY","STU_GPA>=3"],lg:"grp"}),
cmp([["ترتيب الكتابة (احفظه)","Writing order (memorize)"],["ترتيب التنفيذ","Order MySQL runs it"]],[["1. `SELECT`","5"],["2. `FROM`","1"],["3. `WHERE`","2"],["4. `GROUP BY`","3"],["5. `HAVING`","4"],["6. `ORDER BY`","6"]])]},

{ar:"JOIN: الاستعلام من أكثر من جدول",en:"JOIN: query several tables",da:"INNER و LEFT و RIGHT، وربط ثلاثة جداول.",de:"INNER, LEFT and RIGHT, and joining three tables.",b:()=>[
h("متى تحتاجه؟","When do you need it?"),
p("لما تكون المعلومات المطلوبة في **أكثر من جدول**. مثل اسم الطالب (في STUDENT) مع اسم قسمه (في DEPARTMENT). تربطهم بـ **FK = PK**.","When the answer needs columns from **more than one table**, such as a student's name (STUDENT) with the department name (DEPARTMENT). Link them with **FK = PK**."),
sqlPre(`SELECT columns
FROM table1 INNER JOIN table2
ON table1.key = table2.key;`),
X("join-inner",["1. INNER JOIN: المتطابق بس","1. INNER JOIN: matches only"],["اعرض اسم كل طالب واسم قسمه.","Show each student's name and department name."],`SELECT STU_NAME, DEPT_NAME
FROM STUDENT INNER JOIN DEPARTMENT
ON STUDENT.DEPT_ID = DEPARTMENT.DEPT_ID;`,[["ON …","شرط الربط: الـ FK يساوي الـ PK.","The join condition: FK equals PK."],["STUDENT.DEPT_ID","نكتب اسم الجدول لأن العمود موجود في الاثنين.","We name the table because the column is in both."]],{key:{STUDENT:"DEPT_ID",DEPARTMENT:"DEPT_ID"},lg:"join"}),
p("**Huda** ما طلعت لأن ما لها قسم، و **Business** ما طلع لأن ما فيه طلاب.","**Huda** is missing for having no department, and **Business** is missing because it has no students."),
X("join-left",["2. LEFT JOIN: كل اللي على اليسار","2. LEFT JOIN: everything on the left"],["اعرض **كل** الطلاب مع أقسامهم، حتى اللي ما له قسم.","Show **all** students with their departments, even those without one."],`SELECT STU_NAME, DEPT_NAME
FROM STUDENT LEFT JOIN DEPARTMENT
ON STUDENT.DEPT_ID = DEPARTMENT.DEPT_ID;`,[["STUDENT LEFT JOIN …","الجدول المكتوب **قبل** `JOIN` هو اليسار، ويطلع كامل.","The table written **before** `JOIN` is the left one and is kept in full."],["NULL","Huda طلعت، ومكان القسم `NULL`.","Huda appears, with `NULL` for the department."]],{key:{STUDENT:"DEPT_ID",DEPARTMENT:"DEPT_ID"},lg:"join"}),
X("join-right",["3. RIGHT JOIN: كل اللي على اليمين","3. RIGHT JOIN: everything on the right"],["اعرض **كل** الأقسام مع طلابها، حتى القسم الفاضي.","Show **all** departments with their students, even empty ones."],`SELECT STU_NAME, DEPT_NAME
FROM STUDENT RIGHT JOIN DEPARTMENT
ON STUDENT.DEPT_ID = DEPARTMENT.DEPT_ID;`,[["… RIGHT JOIN DEPARTMENT","الجدول المكتوب **بعد** `JOIN` يطلع كامل.","The table written **after** `JOIN` is kept in full."],["NULL","Business طلع بدون طالب.","Business appears with no student."]],{key:{STUDENT:"DEPT_ID",DEPARTMENT:"DEPT_ID"},lg:"join"}),
cmp([["السؤال يقول","The question says"],["استخدم","Use"]],[[["اعرض الطلاب **مع** أقسامهم","Show students **with** their departments"],"`INNER JOIN`"],[["**كل** الطلاب، **حتى** اللي ما له قسم","**All** students, **even** those without a department"],["`LEFT JOIN` والطلاب على اليسار","`LEFT JOIN`, students on the left"]],[["اللي **ما له** قسم أبدًا","Only those with **no** department"],"`LEFT JOIN … WHERE … IS NULL`"]]),
X("join-anti",["4. اللي ما له مقابل","4. Rows with no match"],["اعرض الأقسام اللي ما فيها ولا طالب.","Show departments that have no students."],`SELECT DEPT_NAME
FROM DEPARTMENT LEFT JOIN STUDENT
ON DEPARTMENT.DEPT_ID = STUDENT.DEPT_ID
WHERE STUDENT.STU_ID IS NULL;`,[["LEFT JOIN","يجيب كل الأقسام، والفاضي ياخذ `NULL`.","Brings every department; empty ones get `NULL`."],["WHERE … IS NULL","يبقي الفاضي بس.","Keeps only the empty ones."]],{key:{DEPARTMENT:"DEPT_ID",STUDENT:"DEPT_ID"},lg:"join"}),
X("join-using",["5. USING: لما الاسم نفسه","5. USING: when the name is the same"],["نفس المثال الأول بكتابة أقصر.","The first example, written shorter."],`SELECT STU_NAME, DEPT_NAME
FROM STUDENT INNER JOIN DEPARTMENT
USING (DEPT_ID);`,[["USING (DEPT_ID)","بدل `ON`، بشرط اسم العمود نفسه في الجدولين.","Replaces `ON` when the column has the same name in both tables."]],{q:1}),
X("join-three",["6. ربط ثلاثة جداول","6. Joining three tables"],["اعرض اسم الطالب واسم المادة ودرجته.","Show the student name, course name and grade."],`SELECT S.STU_NAME, C.CRS_NAME, E.GRADE
FROM STUDENT S
INNER JOIN ENROLL E ON S.STU_ID = E.STU_ID
INNER JOIN COURSE C ON E.CRS_ID = C.CRS_ID;`,[["STUDENT S","اسم مختصر للجدول، فنكتب `S.` بدل الاسم الكامل.","A short name for the table, so we write `S.` instead."],["JOIN … JOIN …","ثلاثة جداول = ربطتين. نمر بالجدول الوسيط ENROLL.","Three tables need two joins, going through the bridge ENROLL."]],{tabs:["STUDENT","ENROLL","COURSE"],lg:0}),
X("join-group",["7. JOIN مع GROUP BY","7. JOIN with GROUP BY"],["كم طالب في كل قسم؟ اعرض اسم القسم، حتى الفاضي.","How many students are in each department? Show the name, even for empty ones."],`SELECT D.DEPT_NAME, COUNT(S.STU_ID) AS STUDENTS
FROM DEPARTMENT D LEFT JOIN STUDENT S
ON D.DEPT_ID = S.DEPT_ID
GROUP BY D.DEPT_ID, D.DEPT_NAME;`,[["COUNT(S.STU_ID)","عد عمود من الطلاب مو `*`، عشان القسم الفاضي يطلع 0 مو 1.","Count a student column, not `*`, so the empty department shows 0 and not 1."]],{key:{DEPARTMENT:"DEPT_ID",STUDENT:"DEPT_ID"},lg:"join"}),
X("join-on",["8. الشرط في ON يختلف عن WHERE مع LEFT JOIN","8. With LEFT JOIN, ON and WHERE differ"],["اعرض كل الأقسام، ومعها طلابها من Yanbu بس.","Show every department, with only its Yanbu students."],`SELECT D.DEPT_NAME, S.STU_NAME
FROM DEPARTMENT D LEFT JOIN STUDENT S
ON D.DEPT_ID = S.DEPT_ID AND S.STU_CITY = 'Yanbu';`,[["ON … AND …","الشرط يحدد الطلاب بس، والأقسام تبقى كلها.","Limits the students only; every department stays."],["WHERE …","لو حطيت شرط المدينة في `WHERE` بيختفي قسم Business، لأن مدينته `NULL`.","If the city test were in `WHERE`, Business would vanish, because its city is `NULL`."]],{q:1})]},

{ar:"من النظري للكود",en:"From theory to code",da:"كل فكرة في المحاضرات، وش يقابلها في SQL.",de:"What each lecture idea looks like in SQL.",b:()=>[
h("كل مفهوم ومقابله","Each concept and its code"),
cmp([["المفهوم","Concept"],["المحاضرة","Lecture"],["في SQL","In SQL"]],[
[["الكيان (Entity)","Entity"],"4","`CREATE TABLE`"],
[["الخاصية (Attribute)","Attribute"],"4",["عمود له نوع","A column with a type"]],
[["خاصية إجبارية / اختيارية","Required / optional attribute"],"4",["`NOT NULL` / بدونها","`NOT NULL` / leave it out"]],
[["Entity integrity","Entity integrity"],"3","`PRIMARY KEY`"],
[["Referential integrity","Referential integrity"],"3","`FOREIGN KEY … REFERENCES`"],
[["علاقة 1:M","1:M relationship"],"4",["FK في جهة الـ M","An FK on the M side"]],
[["علاقة 1:1","1:1 relationship"],"4",["FK وعليه `UNIQUE`","An FK that is also `UNIQUE`"]],
[["علاقة M:N","M:N relationship"],"4",["جدول وسيط بمفتاح مركب","A bridge table with a composite key"]],
[["خاصية متعددة القيم","Multivalued attribute"],"4",["جدول لحالها فيه FK","Its own table with an FK"]],
[["خاصية مشتقة (Derived)","Derived attribute"],"4",["احسبها في `SELECT` بدل ما تخزنها","Calculate it in `SELECT` instead of storing it"]],
[["Data dictionary","Data dictionary"],"3","`DESCRIBE STUDENT;`"]]),
X("th-multi",["1. الخاصية متعددة القيم صارت جدول","1. A multivalued attribute becomes a table"],["الطالب له أكثر من جوال. خزنها بشكل صحيح.","A student has several phones. Store them correctly."],`CREATE TABLE STUDENT_PHONE (
    STU_ID  INT         NOT NULL,
    PHONE   VARCHAR(10) NOT NULL,
    PRIMARY KEY (STU_ID, PHONE),
    FOREIGN KEY (STU_ID) REFERENCES STUDENT (STU_ID)
);
INSERT INTO STUDENT_PHONE VALUES
    (101, '0501111111'),
    (101, '0502222222'),
    (102, '0503333333');`,[["PRIMARY KEY (STU_ID, PHONE)","كل جوال في صف لحاله، فما فيه خلية فيها قيمتين (1NF).","One phone per row, so no cell holds two values (1NF)."]],{t:["STUDENT_PHONE"],only:"a"}),
h("التطبيع بالكود (3NF)","Normalization in code (3NF)"),
p("في `EMP_OLD` اسم القسم يعتمد على رقم القسم، مو على الموظف. هذا **transitive dependency**، فيتكرر. الحل: نفصله في جدول.","In `EMP_OLD` the department name depends on the department number, not on the employee. That is a **transitive dependency**, so it repeats. The fix is a separate table."),
X("th-3nf",["2. تقسيم الجدول","2. Split the table"],["حوّل `EMP_OLD` إلى 3NF.","Bring `EMP_OLD` to 3NF."],`CREATE TABLE DEPT (
    D_ID    INT PRIMARY KEY,
    D_NAME  VARCHAR(20) NOT NULL
);
CREATE TABLE EMP (
    E_ID    INT PRIMARY KEY,
    E_NAME  VARCHAR(20) NOT NULL,
    D_ID    INT,
    FOREIGN KEY (D_ID) REFERENCES DEPT (D_ID)
);
INSERT INTO DEPT VALUES (1, 'Sales'), (2, 'HR');
INSERT INTO EMP VALUES
    (1, 'Ali', 1), (2, 'Nora', 1), (3, 'Saad', 2);`,[["DEPT","اسم القسم مكتوب مرة وحدة، فلو تغير تعدل صف واحد بس.","Each name is stored once, so a change touches one row."],["EMP.D_ID","الرابط بين الجدولين.","The link between the two tables."]],{pre:"CREATE TABLE EMP_OLD (E_ID INT PRIMARY KEY, E_NAME VARCHAR(20), D_ID INT, D_NAME VARCHAR(20)); INSERT INTO EMP_OLD VALUES (1,'Ali',1,'Sales'),(2,'Nora',1,'Sales'),(3,'Saad',2,'HR');",bt:["EMP_OLD"],t:["DEPT","EMP"],lg:0}),
h("الجبر العلائقي بالكود","Relational algebra in code"),
cmp([["العملية","Operator"],["في SQL","In SQL"]],[["SELECT",["`WHERE` (صفوف)","`WHERE` (rows)"]],["PROJECT",["`SELECT DISTINCT` مع الأعمدة","`SELECT DISTINCT` with the columns"]],["UNION","`UNION`"],["INTERSECT","`INTERSECT`"],["DIFFERENCE","`EXCEPT`"],["PRODUCT","`CROSS JOIN`"],["JOIN","`INNER JOIN … ON`"]]),
p("المثال على ناديين. الثلاث عمليات تحتاج جدولين **union-compatible**: نفس عدد الأعمدة وأنواعها.","The examples use two clubs. All three need **union-compatible** tables: same number and type of columns."),
X("th-union",["3. UNION: الكل بدون تكرار","3. UNION: everyone, no repeats"],["اعرض كل اللي في أي نادي من الناديين.","List everyone in either club."],`SELECT NAME FROM CHESS_CLUB
UNION
SELECT NAME FROM SPORT_CLUB;`,[["UNION","Omar و Lina في الناديين وطلعوا مرة وحدة.","Omar and Lina are in both and appear once."]],{club:1,tabs:["CHESS_CLUB","SPORT_CLUB"],lg:0}),
X("th-inter",["4. INTERSECT: المشترك","4. INTERSECT: in both"],["اعرض اللي في الناديين مع بعض.","List those in both clubs."],`SELECT NAME FROM CHESS_CLUB
INTERSECT
SELECT NAME FROM SPORT_CLUB;`,[["INTERSECT","يشتغل في MySQL 8.0.31 وما بعده.","Works in MySQL 8.0.31 and later."]],{club:1,q:1}),
X("th-except",["5. EXCEPT: في الأول ومو في الثاني","5. EXCEPT: in the first, not the second"],["اعرض اللي في نادي الشطرنج ومو في نادي الرياضة.","List those in the chess club but not in the sport club."],`SELECT NAME FROM CHESS_CLUB
EXCEPT
SELECT NAME FROM SPORT_CLUB;`,[["EXCEPT","هي DIFFERENCE. الترتيب يفرق: لو عكست الجدولين تتغير النتيجة.","This is DIFFERENCE. Order matters: swap the tables and the result changes."]],{club:1,q:1}),
X("th-full",["6. FULL OUTER JOIN في MySQL","6. FULL OUTER JOIN in MySQL"],["اعرض كل الطلاب وكل الأقسام، المتطابق وغيره.","Show all students and all departments, matched or not."],`SELECT STU_NAME, DEPT_NAME
FROM STUDENT LEFT JOIN DEPARTMENT USING (DEPT_ID)
UNION
SELECT STU_NAME, DEPT_NAME
FROM STUDENT RIGHT JOIN DEPARTMENT USING (DEPT_ID);`,[["LEFT … UNION … RIGHT","MySQL ما عنده `FULL OUTER JOIN`، فنجمع الاثنين.","MySQL has no `FULL OUTER JOIN`, so we combine both."]],{q:1})]},

{ar:"صحّح الخطأ",en:"Fix the error",da:"أشهر الأخطاء، على شكل سؤال Evaluating and Correcting SQL.",de:"The usual mistakes, in the style of the Evaluating and Correcting SQL question.",b:()=>[
p("اقرأ الكود وحاول تطلع الغلط قبل ما تفتح الحل. افحص بالترتيب: ترتيب الأوامر، الفواصل والأقواس، علامات النص، أسماء الأعمدة، ثم المنطق.","Read the code and find the mistake before opening the answer. Check in order: clause order, commas and brackets, quotes, column names, then logic."),
X("fx-quote",["كود 1","Code 1"],["اعرض طلاب Yanbu.","Show students from Yanbu."],`SELECT * FROM STUDENT WHERE STU_CITY = 'Yanbu';`,[],{bad:`SELECT * FROM STUDENT WHERE STU_CITY = Yanbu;`,fix:["النص لازم بين علامتين. بدونها MySQL يحسبها اسم عمود.","Text needs quotes. Without them MySQL looks for a column with that name."],src:{STUDENT:["STU_CITY='Yanbu'"]}}),
X("fx-order",["كود 2","Code 2"],["اعرض الطلاب اللي معدلهم فوق 3 مرتبين بالاسم.","Show students with a GPA above 3, sorted by name."],`SELECT STU_NAME, STU_GPA FROM STUDENT
WHERE STU_GPA > 3
ORDER BY STU_NAME;`,[],{bad:`SELECT STU_NAME, STU_GPA FROM STUDENT
ORDER BY STU_NAME
WHERE STU_GPA > 3;`,fix:["`WHERE` تجي قبل `ORDER BY`. و `ORDER BY` دايم في الآخر.","`WHERE` comes before `ORDER BY`, and `ORDER BY` is always last."],q:1}),
X("fx-null",["كود 3","Code 3"],["اعرض التسجيلات اللي ما لها درجة.","Show enrollments with no grade."],`SELECT * FROM ENROLL WHERE GRADE IS NULL;`,[],{bad:`SELECT * FROM ENROLL WHERE GRADE = NULL;`,fix:["`= NULL` ما ترجع ولا صف، لأن `NULL` مو قيمة تتقارن. استخدم `IS NULL`.","`= NULL` returns no rows, because `NULL` is not a value you can compare. Use `IS NULL`."],src:{ENROLL:["GRADE IS NULL"]}}),
X("fx-having",["كود 4","Code 4"],["اعرض المواد اللي فيها أكثر من طالبين.","Show courses with more than two students."],`SELECT CRS_ID, COUNT(*) AS STUDENTS
FROM ENROLL
GROUP BY CRS_ID
HAVING COUNT(*) > 2;`,[],{bad:`SELECT CRS_ID, COUNT(*) AS STUDENTS
FROM ENROLL
WHERE COUNT(*) > 2
GROUP BY CRS_ID;`,fix:["`WHERE` ما تقبل دالة تجميعية. الشرط على المجموعة مكانه `HAVING` بعد `GROUP BY`.","`WHERE` cannot use an aggregate. A condition on a group goes in `HAVING`, after `GROUP BY`."],grp:["ENROLL","CRS_ID"],lg:"grp"}),
X("fx-group",["كود 5","Code 5"],["كم طالب في كل مدينة؟","How many students are in each city?"],`SELECT STU_CITY, COUNT(*) AS STUDENTS
FROM STUDENT
GROUP BY STU_CITY;`,[],{bad:`SELECT STU_NAME, STU_CITY, COUNT(*) AS STUDENTS
FROM STUDENT
GROUP BY STU_CITY;`,fix:["`STU_NAME` مو في `GROUP BY` ولا داخل دالة. المدينة فيها أكثر من اسم، أي واحد يعرض؟ احذفه. **انتبه:** سلايد اللاب الرابع فيه أمثلة بنفس الشكل، وإعدادات MySQL 8 الافتراضية ترفضها.","`STU_NAME` is neither in `GROUP BY` nor inside a function. A city has several names, so which one should show? Remove it. **Watch out:** the Lab 4 slides have examples in this form, and MySQL 8 rejects them by default."],grp:["STUDENT","STU_CITY"],lg:"grp"}),
X("fx-count",["كود 6","Code 6"],["أضف مادة Security رقمها NET400 وساعاتها 3.","Add course NET400, named Security, with 3 credits."],`INSERT INTO COURSE (CRS_ID, CRS_NAME, CRS_CREDIT)
VALUES ('NET400', 'Security', 3);`,[],{bad:`INSERT INTO COURSE (CRS_ID, CRS_NAME, CRS_CREDIT)
VALUES ('NET400', 'Security');`,fix:["ثلاثة أعمدة وقيمتين بس. العدد والترتيب لازم يتطابقون.","Three columns but only two values. The number and order must match."],t:["COURSE"]}),
X("fx-update",["كود 7","Code 7"],["غيّر مدينة الطالب 104 إلى Yanbu.","Change student 104's city to Yanbu."],`UPDATE STUDENT
SET STU_CITY = 'Yanbu'
WHERE STU_ID = 104;`,[],{bad:`UPDATE TABLE STUDENT
STU_CITY = 'Yanbu'
WHERE STU_ID = 104;`,fix:["غلطتين: ما نكتب `TABLE` بعد `UPDATE`، وناقص `SET`.","Two mistakes: `TABLE` does not follow `UPDATE`, and `SET` is missing."],t:["STUDENT"]}),
X("fx-delete",["كود 8","Code 8"],["احذف الطالبة 105.","Delete student 105."],`DELETE FROM STUDENT WHERE STU_ID = 105;`,[],{bad:`DELETE * FROM STUDENT WHERE STU_ID = 105;`,fix:["`DELETE` تحذف الصف كامل، فما لها `*` ولا أعمدة.","`DELETE` removes the whole row, so it takes no `*` or columns."],t:["STUDENT"]}),
X("fx-setand",["كود 9","Code 9"],["خل الطالب 102 من Madinah ومعدله 3.00.","Set student 102's city to Madinah and GPA to 3.00."],`UPDATE STUDENT
SET STU_CITY = 'Madinah', STU_GPA = 3.00
WHERE STU_ID = 102;`,[],{bad:`UPDATE STUDENT
SET STU_GPA = 3.00 AND STU_CITY = 'Madinah'
WHERE STU_ID = 102;`,fix:["بين الأعمدة في `SET` فاصلة مو `AND`. مع `AND` يحسبها شرط صح أو غلط، فيصير المعدل 0 والمدينة ما تتغير.","Columns in `SET` are separated by a comma, not `AND`. With `AND` it becomes a true/false test, so the GPA turns into 0 and the city never changes."],t:["STUDENT"]}),
X("fx-create",["كود 10","Code 10"],["أنشئ جدول المعلمين.","Create a teacher table."],`CREATE TABLE TEACHER (
    T_ID    INT NOT NULL,
    T_NAME  VARCHAR(30) NOT NULL,
    PRIMARY KEY (T_ID)
);`,[],{bad:`CREATE TABLE TEACHER (
    T_ID    INT NOT NULL
    T_NAME  VARCHAR NOT NULL,
    PRIMARY KEY (T_ID),
);`,fix:["ثلاث غلطات: ناقص فاصلة بعد `T_ID`، و `VARCHAR` لازم لها طول، وفيه فاصلة زايدة بعد آخر سطر.","Three mistakes: a missing comma after `T_ID`, no length on `VARCHAR`, and an extra comma after the last line."],desc:["TEACHER"],only:"a"}),
X("fx-fk",["كود 11","Code 11"],["اربط جدول الغرف بجدول الأقسام.","Link a room table to the department table."],`CREATE TABLE ROOM (
    ROOM_ID  INT PRIMARY KEY,
    DEPT_ID  INT,
    FOREIGN KEY (DEPT_ID) REFERENCES DEPARTMENT (DEPT_ID)
);`,[],{bad:`CREATE TABLE ROOM (
    ROOM_ID  INT PRIMARY KEY,
    FOREIGN KEY (DEPT_ID) REFERENCES DEPARTMENT (DEPT_ID)
);`,fix:["لازم تعرّف العمود `DEPT_ID` في الجدول أول، وبعدها تخليه FK.","Define the column `DEPT_ID` in this table first, then make it an FK."],desc:["ROOM"],only:"a"}),
X("fx-ambig",["كود 12","Code 12"],["اعرض اسم الطالب ورقم قسمه واسم القسم.","Show the student name, department number and department name."],`SELECT STU_NAME, STUDENT.DEPT_ID, DEPT_NAME
FROM STUDENT INNER JOIN DEPARTMENT
ON STUDENT.DEPT_ID = DEPARTMENT.DEPT_ID;`,[],{bad:`SELECT STU_NAME, DEPT_ID, DEPT_NAME
FROM STUDENT INNER JOIN DEPARTMENT
ON STUDENT.DEPT_ID = DEPARTMENT.DEPT_ID;`,fix:["`DEPT_ID` موجود في الجدولين (ambiguous). حدد: `STUDENT.DEPT_ID`.","`DEPT_ID` is in both tables, so it is ambiguous. Say which: `STUDENT.DEPT_ID`."],q:1}),
X("fx-noon",["كود 13","Code 13"],["اعرض كل طالب مع قسمه.","Show each student with their department."],`SELECT STU_NAME, DEPT_NAME
FROM STUDENT INNER JOIN DEPARTMENT
ON STUDENT.DEPT_ID = DEPARTMENT.DEPT_ID;`,[],{bad:`SELECT STU_NAME, DEPT_NAME
FROM STUDENT INNER JOIN DEPARTMENT;`,fix:["ناقص شرط الربط `ON`. بدونه يصير PRODUCT: كل طالب مع كل قسم، 5 × 3 = 15 صف.","The `ON` condition is missing. Without it you get a PRODUCT: every student with every department, 5 × 3 = 15 rows."],q:1}),
X("fx-alter",["كود 14","Code 14"],["أضف عمود البريد لجدول الطلاب.","Add an email column to STUDENT."],`ALTER TABLE STUDENT
ADD STU_EMAIL VARCHAR(50);`,[],{bad:`UPDATE STUDENT
ADD STU_EMAIL VARCHAR(50);`,fix:["إضافة عمود تغيير في الهيكل، يعني `ALTER TABLE`. أما `UPDATE` فللقيم.","Adding a column changes the structure, so it needs `ALTER TABLE`. `UPDATE` is for values."],t:["STUDENT"]})]},

{ar:"تدريب على الاختبار",en:"Exam practice",da:"جدولين جديدة وأسئلة كتابة SQL، جاوب ثم شف الحل.",de:"Two new tables and SQL writing questions. Answer, then check.",b:()=>[
p("جداول جديدة عشان تتأكد إنك فاهم مو حافظ. اكتب الحل على ورقة أول، بعدين افتحه.","New tables, to check that you understand rather than remember. Write your answer on paper first, then open the solution."),
sqBase("BRANCH","EMPLOYEE"),
note("tip","خطة الحل: 1) جدول واحد ولا أكثر؟ 2) هل فيه شرط على صفوف؟ `WHERE` 3) فيه «لكل»؟ `GROUP BY` 4) شرط على العدد أو المتوسط؟ `HAVING` 5) ترتيب؟ `ORDER BY`","A plan: 1) one table or more? 2) a condition on rows? `WHERE` 3) an \"each\"? `GROUP BY` 4) a condition on a count or average? `HAVING` 5) sorting? `ORDER BY`"),
X("pr-1",["سؤال 1","Question 1"],["أضف الموظفة Hind رقمها 6، وظيفتها Sales، راتبها 6000، تعينت 2024-02-01، في فرع 2.","Add employee Hind, number 6, job Sales, salary 6000, hired 2024-02-01, branch 2."],`INSERT INTO EMPLOYEE
VALUES (6, 'Hind', 'Sales', 6000, '2024-02-01', 2);`,[],{hide:1,db:2,t:["EMPLOYEE"]}),
X("pr-2",["سؤال 2","Question 2"],["زد رواتب موظفي Sales بنسبة 10%.","Raise the salary of all Sales employees by 10%."],`UPDATE EMPLOYEE
SET EMP_SALARY = EMP_SALARY * 1.10
WHERE EMP_JOB = 'Sales';`,[["* 1.10","الراتب الأصلي + 10% منه.","The original salary plus 10% of it."]],{hide:1,db:2,t:["EMPLOYEE"]}),
X("pr-3",["سؤال 3","Question 3"],["انقل الموظف 5 إلى فرع 3.","Move employee 5 to branch 3."],`UPDATE EMPLOYEE
SET BR_ID = 3
WHERE EMP_ID = 5;`,[],{hide:1,db:2,t:["EMPLOYEE"]}),
X("pr-4",["سؤال 4","Question 4"],["احذف الموظفين اللي راتبهم أقل من 6000.","Delete employees who earn less than 6000."],`DELETE FROM EMPLOYEE
WHERE EMP_SALARY < 6000;`,[],{hide:1,db:2,t:["EMPLOYEE"]}),
X("pr-5",["سؤال 5","Question 5"],["أضف عمود الهاتف `BR_PHONE` لجدول الفروع.","Add a phone column `BR_PHONE` to the branch table."],`ALTER TABLE BRANCH
ADD BR_PHONE VARCHAR(10);`,[],{hide:1,db:2,t:["BRANCH"]}),
X("pr-6",["سؤال 6","Question 6"],["اعرض أسماء ورواتب الموظفين اللي رواتبهم من 6500 إلى 9000، من الأعلى.","Show the names and salaries of employees earning 6500 to 9000, highest first."],`SELECT EMP_NAME, EMP_SALARY
FROM EMPLOYEE
WHERE EMP_SALARY BETWEEN 6500 AND 9000
ORDER BY EMP_SALARY DESC;`,[],{hide:1,db:2,src:{EMPLOYEE:["EMP_SALARY BETWEEN 6500 AND 9000",["EMP_NAME","EMP_SALARY"]]}}),
X("pr-7",["سؤال 7","Question 7"],["اعرض الموظفين اللي تعينوا بعد 2021-01-01 ووظيفتهم مو Manager.","Show employees hired after 2021-01-01 who are not managers."],`SELECT *
FROM EMPLOYEE
WHERE HIRE_DATE > '2021-01-01'
  AND EMP_JOB <> 'Manager';`,[["'2021-01-01'","التاريخ بين علامتين، و `&gt;` يعني بعده.","The date goes in quotes, and `&gt;` means after."]],{hide:1,db:2,src:{EMPLOYEE:["HIRE_DATE>'2021-01-01' AND EMP_JOB<>'Manager'"]}}),
X("pr-8",["سؤال 8","Question 8"],["اعرض الموظفين اللي ثالث حرف في اسمهم e.","Show employees whose name has e as its third letter."],`SELECT *
FROM EMPLOYEE
WHERE EMP_NAME LIKE '__e%';`,[["'__e%'","شرطتين تحت = حرفين، ثم e، ثم أي شيء.","Two underscores = two characters, then e, then anything."]],{hide:1,db:2,src:{EMPLOYEE:["EMP_NAME LIKE '__e%'"]}}),
X("pr-9",["سؤال 9","Question 9"],["احسب عدد الموظفين ومتوسط الراتب لكل وظيفة.","Find the number of employees and average salary for each job."],`SELECT EMP_JOB, COUNT(*) AS EMPLOYEES,
       AVG(EMP_SALARY) AS AVG_SALARY
FROM EMPLOYEE
GROUP BY EMP_JOB;`,[],{hide:1,db:2,grp:["EMPLOYEE","EMP_JOB"],lg:"grp"}),
X("pr-10",["سؤال 10","Question 10"],["اعرض الوظائف اللي مجموع رواتبها أكثر من 10000.","Show jobs whose total salary is above 10000."],`SELECT EMP_JOB, SUM(EMP_SALARY) AS TOTAL
FROM EMPLOYEE
GROUP BY EMP_JOB
HAVING SUM(EMP_SALARY) > 10000;`,[],{hide:1,db:2,grp:["EMPLOYEE","EMP_JOB"],lg:"grp"}),
X("pr-11",["سؤال 11","Question 11"],["اعرض اسم كل موظف ومدينة فرعه، وخل الموظف اللي بدون فرع يطلع.","Show each employee's name and branch city, including employees with no branch."],`SELECT E.EMP_NAME, B.BR_CITY
FROM EMPLOYEE E LEFT JOIN BRANCH B
ON E.BR_ID = B.BR_ID;`,[["LEFT JOIN","نبي **كل** الموظفين، فهم على اليسار.","We want **all** employees, so they are on the left."]],{hide:1,db:2,key:{EMPLOYEE:"BR_ID",BRANCH:"BR_ID"},lg:"join"}),
X("pr-12",["سؤال 12","Question 12"],["اعرض مدينة كل فرع وعدد موظفيه، للفروع اللي فيها أكثر من موظف، مرتبة بالمدينة.","Show each branch city and its number of employees, for branches with more than one employee, sorted by city."],`SELECT B.BR_CITY, COUNT(E.EMP_ID) AS EMPLOYEES
FROM BRANCH B INNER JOIN EMPLOYEE E
ON B.BR_ID = E.BR_ID
GROUP BY B.BR_ID, B.BR_CITY
HAVING COUNT(E.EMP_ID) > 1
ORDER BY B.BR_CITY;`,[["JOIN + GROUP BY + HAVING","المدينة في جدول والموظفين في جدول، والشرط على العدد.","The city and the employees are in different tables, and the condition is on a count."]],{hide:1,db:2,key:{BRANCH:"BR_ID",EMPLOYEE:"BR_ID"},lg:"join"}),
X("pr-13",["سؤال 13","Question 13"],["أنشئ جدول المشاريع: رقم يزيد تلقائي، واسم إجباري، وميزانية أكبر من صفر، وكل مشروع يديره موظف.","Create a project table: an automatic number, a required name, a budget above zero, and one employee who manages each project."],`CREATE TABLE PROJECT (
    PROJ_ID      INT          NOT NULL AUTO_INCREMENT,
    PROJ_NAME    VARCHAR(40)  NOT NULL,
    PROJ_BUDGET  DECIMAL(10,2) CHECK (PROJ_BUDGET > 0),
    EMP_ID       INT          NOT NULL,
    PRIMARY KEY (PROJ_ID),
    FOREIGN KEY (EMP_ID) REFERENCES EMPLOYEE (EMP_ID)
);`,[["EMP_ID INT NOT NULL","كل مشروع **لازم** له مدير، فالـ FK إجباري.","Every project **must** have a manager, so the FK is required."]],{hide:1,db:2,desc:["PROJECT"],only:"a"}),
X("pr-14",["سؤال 14: من وصف إلى جداول","Question 14: from a description to tables"],["الموظف يشتغل في مشاريع كثير، والمشروع فيه موظفين كثير، ونسجل ساعات كل موظف. اكتب الجدول الناقص.","An employee works on many projects, and a project has many employees. We record each employee's hours. Write the missing table."],`CREATE TABLE WORKS_ON (
    EMP_ID   INT NOT NULL,
    PROJ_ID  INT NOT NULL,
    HOURS    INT,
    PRIMARY KEY (EMP_ID, PROJ_ID),
    FOREIGN KEY (EMP_ID) REFERENCES EMPLOYEE (EMP_ID),
    FOREIGN KEY (PROJ_ID) REFERENCES PROJECT (PROJ_ID)
);`,[["M:N","«كثير وكثير» = جدول وسيط بمفتاح مركب.","\"Many and many\" = a bridge table with a composite key."],["HOURS","تخص العلاقة نفسها، فمكانها الجدول الوسيط.","It describes the relationship itself, so it belongs in the bridge table."]],{hide:1,db:2,pre:"CREATE TABLE PROJECT (PROJ_ID INT PRIMARY KEY, PROJ_NAME VARCHAR(40));",desc:["WORKS_ON"],only:"a"})]}
];

function SQLR(main,n){
  const S=SQ[n-1];
  if(!S){main.innerHTML=`<div class="lh"><div class="wrap"><h1>${t("مراجعة الأكواد: SQL","Code review: SQL")}</h1><p>${t("كيف تكتب الكود، وكيف يأثر على الجدول قبل وبعد. الأكواد على MySQL Workbench، والنتائج من تشغيل فعلي على MySQL 8.0.","How to write the code, and what it does to the table before and after. The code is for MySQL Workbench, and the results come from running it on MySQL 8.0.")}</p></div></div><div class="wrap"><div class="lecs">${SQ.map((s,i)=>`<a class="lec" href="#sql-${i+1}"><span class="n">${i+1}</span><h3>${md(t(s.ar,s.en))}</h3><p>${md(t(s.da,s.de))}</p></a>`).join("")}</div></div>`;return dress(main)}
  const body=S.b().join("");
  main.innerHTML=`<div class="lh"><div class="wrap"><h1>${md(t(S.ar,S.en))}</h1><p>${md(t(S.da,S.de))}</p><div class="seg">${SQ.map((x,i)=>`<a class="btn${i===n-1?" p":""}" href="#sql-${i+1}" title="${t(x.ar,x.en)}" aria-label="${t(x.ar,x.en)}">${i+1}</a>`).join("")}</div></div></div><div class="wrap"><section class="rv sqr">${body}</section>
  <div class="btns" style="margin-top:28px">${SQ[n]?`<a class="btn p" href="#sql-${n+1}">${t("التالي:","Next:")} ${md(t(SQ[n].ar,SQ[n].en))}</a>`:""}<a class="btn" href="#sql">${t("كل أقسام الأكواد","All code sections")}</a></div></div>`;
  dress(main);
}
