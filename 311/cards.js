// Flashcards: [lecture, English term, Arabic term, Arabic definition, English definition]
const DECK=[
[1,'Data','البيانات','حقائق خام لم تُعالج بعد. مثل 87.','Raw facts that have not yet been processed, e.g. 87.'],
[1,'Information','المعلومات','بيانات عولجت فصار لها معنى وسياق. مثل: متوسط الشعبة 87.','Data that has been processed to reveal its meaning, e.g. the section average is 87.'],
[1,'Database','قاعدة البيانات','هيكل مشترك ومتكامل يخزن بيانات المستخدم (end-user data) والـ metadata.','A shared, integrated structure that stores end-user data and metadata.'],
[1,'Metadata','البيانات الوصفية','بيانات عن البيانات: الأسماء والأنواع والقيود والعلاقات.','Data about data: names, types, constraints and relationships.'],
[1,'DBMS','نظام إدارة قواعد البيانات','مجموعة برامج تدير هيكل قاعدة البيانات وتتحكم في الوصول لها.','A collection of programs that manages the database structure and controls access to its data.'],
[1,'Single-user database','قاعدة لمستخدم واحد','تدعم مستخدم واحد في الوقت. على جهاز شخصي تسمى desktop database.','Supports one user at a time. On a personal computer it is a desktop database.'],
[1,'Workgroup database','قاعدة مجموعة عمل','متعددة المستخدمين لمجموعة صغيرة أو قسم (عادة أقل من 50).','Multiuser, for a small group or department (usually under 50).'],
[1,'Enterprise database','قاعدة مؤسسة','متعددة المستخدمين للمؤسسة كلها (أكثر من 50، غالبا مئات).','Multiuser, for the entire organization (more than 50 users).'],
[1,'Centralized / Distributed database','مركزية / موزعة','المركزية: كل البيانات في موقع واحد. الموزعة: في عدة مواقع.','Centralized: data at one site. Distributed: data across several sites.'],
[1,'Operational database','قاعدة تشغيلية','للعمليات اليومية. تسمى transactional أو production.','Supports day-to-day operations; also transactional or production.'],
[1,'Data warehouse','مستودع البيانات','يخزن بيانات تاريخية لدعم القرارات التكتيكية والاستراتيجية.','Stores historical data for tactical and strategic decisions.'],
[1,'Structured / Unstructured data','بيانات مهيكلة / غير مهيكلة','المهيكلة لها تنسيق محدد للتخزين والمعالجة. غير المهيكلة بالشكل الخام اللي جات فيه.','Structured data is formatted for storage and use. Unstructured data exists in its raw state.'],
[1,'Field / Record / File','حقل / سجل / ملف','الحقل معلومة واحدة. السجل حقول مترابطة. الملف سجلات مترابطة.','A field holds one item. A record is a set of related fields. A file is a set of related records.'],
[1,'Structural dependence','الاعتمادية الهيكلية','الوصول للملف يعتمد على هيكله: لو تغير الهيكل تتعدل البرامج.','Access depends on file structure: changing it forces program changes.'],
[1,'Data dependence','اعتمادية البيانات','الوصول يتأثر لما تتغير خصائص تخزين البيانات (مثل النوع).','Access changes when data storage characteristics (e.g. type) change.'],
[1,'Data redundancy','تكرار البيانات','تخزين نفس البيانات في أماكن مختلفة بدون داعي.','The same data stored unnecessarily in different places.'],
[1,'Data inconsistency','عدم اتساق البيانات','نسخ مختلفة ومتعارضة من نفس البيانات.','Different and conflicting versions of the same data.'],
[1,'Data anomaly','شذوذ البيانات','مشكلة تظهر لما ما تتطبق التغييرات بنجاح: update و insertion و deletion.','Appears when changes to redundant data are not made successfully: update, insertion, deletion.'],
[1,'Five components of a database system','مكونات نظام قاعدة البيانات الخمسة','Hardware و Software و People و Procedures و Data.','Hardware, software, people, procedures and data.'],
[1,'Data dictionary (DBMS function)','إدارة قاموس البيانات','وظيفة تخزن تعريفات عناصر البيانات وعلاقاتها.','The DBMS function that stores definitions of data elements and their relationships.'],
[1,'Query language','لغة الاستعلام','لغة غير إجرائية: تحدد **وش** تبغى بدون **كيف**. المعيار هو SQL.','A nonprocedural language: say **what** must be done, not **how**. SQL is the standard.'],
[2,'Data model','نموذج البيانات','تمثيل مبسط، غالبا رسومي، لهياكل بيانات واقعية معقدة.','A simplified, usually graphical, representation of complex real-world data structures.'],
[2,'Entity','الكيان','أي شيء نجمع عنه بيانات: شخص، مكان، شيء، حدث.','Anything about which data is collected: person, place, thing or event.'],
[2,'Attribute','الخاصية','صفة من صفات الكيان.','A characteristic of an entity.'],
[2,'Relationship','العلاقة','ارتباط بين الكيانات: 1:1 أو 1:M أو M:N.','An association among entities: 1:1, 1:M or M:N.'],
[2,'Constraint','القيد','قاعدة على البيانات تضمن سلامتها.','A restriction placed on data to ensure integrity.'],
[2,'Business rule','قاعدة العمل','وصف مختصر ودقيق لسياسة أو إجراء أو مبدأ في المؤسسة.','A brief, precise description of a policy, procedure or principle in an organization.'],
[2,'Hierarchical model','النموذج الهرمي','شجرة مقلوبة. كل ابن له أب واحد. من الستينات.','An upside-down tree; each child has one parent. 1960s.'],
[2,'Network model','النموذج الشبكي','السجل ممكن له أكثر من أب. العلاقة اسمها set (owner و member).','A record may have more than one parent. A relationship is a set (owner, member).'],
[2,'Schema / Subschema','المخطط / المخطط الفرعي','Schema: تصور القاعدة كاملة. Subschema: الجزء اللي يشوفه التطبيق.','Schema: organization of the entire database. Subschema: the portion a program sees.'],
[2,'DDL / DML','لغة تعريف / لغة إدارة البيانات','DDL تعرّف الهيكل. DML تتعامل مع البيانات.','DDL defines the schema. DML works with the data.'],
[2,'Relational model','النموذج العلائقي','قدمه Codd سنة 1970 في IBM. البيانات في جداول مرتبطة بخصائص مشتركة.','Introduced by Codd in 1970 at IBM. Data in tables linked by common attributes.'],
[2,'Tuple','الصف','صف واحد في الجدول العلائقي.','A row in a relation.'],
[2,'ERD','مخطط الكيان والعلاقة','رسم للكيانات وخصائصها وعلاقاتها. قدمه Peter Chen سنة 1976.','A graphic of entities, attributes and relationships. Introduced by Peter Chen in 1976.'],
[2,'Object / Class','الكائن / الصنف','الكائن بيانات مع عملياتها. الصنف مجموعة كائنات متشابهة.','An object holds data plus its operations. A class is a set of similar objects.'],
[2,'Inheritance','الوراثة','الصنف الابن ياخذ خصائص وعمليات الأب.','A child class inherits the parent\'s attributes and methods.'],
[2,'Big Data','البيانات الضخمة','إدارة كميات هائلة من بيانات الويب واستخراج فائدة منها بأداء عالي وتكلفة قليلة.','Managing large web-generated data and deriving insight, at high performance and low cost.'],
[2,'Key-value model','نموذج المفتاح والقيمة','كل بيانة زوج: مفتاح تقابله قيمة.','Each item is a pair: a key with a corresponding value.'],
[2,'Eventual consistency','الاتساق في النهاية','التحديثات توصل لكل النسخ مع الوقت.','Updates propagate so that all copies are eventually consistent.'],
[2,'External model','النموذج الخارجي','نظرة المستخدم النهائي للبيانات.','The end users\' view of the data.'],
[2,'Conceptual model','النموذج المفاهيمي','نظرة شاملة للقاعدة كلها. مستقل عن البرنامج والعتاد.','A global view of the entire database. Software- and hardware-independent.'],
[2,'Internal model','النموذج الداخلي','القاعدة كما يشوفها الـ DBMS. يعتمد على البرنامج.','The database as seen by the DBMS. Software-dependent.'],
[2,'Physical model','النموذج الفيزيائي','أدنى مستوى: كيف تتخزن البيانات على الأقراص.','The lowest level: how data is saved on storage media.'],
[2,'Logical / Physical independence','الاستقلالية المنطقية / الفيزيائية','المنطقية: تغير الداخلي بدون تأثير على المفاهيمي. الفيزيائية: تغير الفيزيائي بدون تأثير على الداخلي.','Logical: change the internal without affecting the conceptual. Physical: change the physical without affecting the internal.'],
[3,'Functional dependence','الاعتمادية الوظيفية','B تعتمد على A إذا كل قيمة A لها قيمة B وحدة. `A → B`','B depends on A if each value of A has one value of B. `A → B`'],
[3,'Superkey','المفتاح الفائق','أي مجموعة خصائص تميّز كل صف.','Any set of attributes that uniquely identifies each row.'],
[3,'Candidate key','المفتاح المرشح','superkey أدنى: بدون خصائص زائدة.','A minimal superkey: no unnecessary attributes.'],
[3,'Primary key (PK)','المفتاح الأساسي','candidate key اخترناه لتمييز الصفوف. ما يقبل null.','The candidate key chosen to identify rows. Cannot be null.'],
[3,'Foreign key (FK)','المفتاح الأجنبي','خاصية تطابق PK في جدول ثاني أو تكون null.','An attribute that matches a PK in another table or is null.'],
[3,'Secondary key','المفتاح الثانوي','يُستخدم لاسترجاع البيانات فقط.','Used strictly for data retrieval.'],
[3,'Composite key','المفتاح المركب','مفتاح من أكثر من خاصية.','A key made of more than one attribute.'],
[3,'Entity integrity','سلامة الكيان','كل PK فريد ولا جزء منه null.','Every PK is unique and no part of it is null.'],
[3,'Referential integrity','السلامة المرجعية','كل FK يطابق PK موجود أو يكون null.','Every FK matches an existing PK or is null.'],
[3,'Null','القيمة الفارغة','ما فيه قيمة: غير معروفة أو مفقودة أو لا تنطبق.','No value: unknown, missing or not applicable.'],
[3,'Flag','العلم','قيمة خاصة تدل على غياب قيمة، بدل null. مثل -99.','A special value that marks a missing value instead of null, e.g. -99.'],
[3,'SELECT / PROJECT','اختيار صفوف / أعمدة','SELECT ترجع صفوف. PROJECT ترجع أعمدة.','SELECT yields rows. PROJECT yields columns.'],
[3,'UNION / INTERSECT / DIFFERENCE','اتحاد / تقاطع / فرق','الكل بدون تكرار / المشترك / في الأول فقط. لازم union-compatible.','All without duplicates / common / only in the first. Must be union-compatible.'],
[3,'PRODUCT','الضرب الديكارتي','كل الأزواج الممكنة من صفوف الجدولين.','All possible pairs of rows from two tables.'],
[3,'DIVIDE','القسمة','قيم مرتبطة بكل قيم الجدول الثاني.','Values associated with every value in the second table.'],
[3,'Natural / Equi / Theta join','أنواع الربط بالشرط','Natural: أعمدة لها نفس الاسم. Equi: شرط مساواة. Theta: مقارنة ثانية.','Natural: same-named columns. Equi: equality condition. Theta: another comparison.'],
[3,'Inner / Outer join','ربط داخلي / خارجي','الداخلي يرجع المتطابق فقط. الخارجي يبقي غير المتطابق مع null.','Inner returns only matches. Outer keeps unmatched rows with nulls.'],
[3,'Data dictionary','قاموس البيانات','وصف مفصل لكل الجداول اللي أنشأها المستخدم والمصمم.','A detailed accounting of all tables created by the user and designer.'],
[3,'System catalog','كتالوج النظام','قاموس بيانات يصف كل كائنات القاعدة. أشمل من القاموس.','Describes all objects in the database. Broader than the data dictionary.'],
[3,'Homonym / Synonym','متجانس / مرادف','Homonym: نفس الاسم لخصائص مختلفة. Synonym: أسماء مختلفة لنفس الخاصية.','Homonym: same name, different attributes. Synonym: different names, same attribute.'],
[3,'Index','الفهرس','تركيب مرتب من مفاتيح ومؤشرات يسرّع الوصول للصفوف.','An orderly arrangement of keys and pointers that speeds access to rows.'],
[3,'Unique index','الفهرس الفريد','كل مفتاح فيه يأشر على صف واحد فقط.','Each key has only one row associated with it.'],
[4,'Required / Optional attribute','خاصية إجبارية / اختيارية','الإجبارية لازم لها قيمة. الاختيارية ممكن تكون null.','Required must have a value. Optional may be null.'],
[4,'Domain','المجال','مجموعة القيم الممكنة للخاصية.','The set of possible values for an attribute.'],
[4,'Identifier','المعرّف','خاصية أو أكثر تميّز كل عنصر.','One or more attributes that identify each entity instance.'],
[4,'Composite / Simple attribute','خاصية مركبة / بسيطة','المركبة تنقسم لأجزاء. البسيطة ذرية ما تنقسم.','Composite can be subdivided. Simple cannot.'],
[4,'Multivalued attribute','خاصية متعددة القيم','لها عدة قيم لنفس العنصر. خط مزدوج في Chen.','Can have many values. Double line in Chen.'],
[4,'Derived attribute','خاصية مشتقة','تنحسب من خصائص ثانية. خط متقطع في Chen.','Calculated from other attributes. Dashed line in Chen.'],
[4,'Connectivity','نوع الارتباط','تصنيف العلاقة: 1:1 أو 1:M أو M:N.','The relationship classification: 1:1, 1:M or M:N.'],
[4,'Cardinality','العددية','أقل وأكثر عدد مرات الارتباط (min, max).','The minimum and maximum number of occurrences (min, max).'],
[4,'Existence dependence','اعتمادية الوجود','الكيان ما يوجد بدون كيان مرتبط.','The entity cannot exist without a related entity.'],
[4,'Strong (identifying) relationship','علاقة قوية','PK الابن يشمل PK الأب. خط متصل.','The child\'s PK includes the parent\'s PK. Solid line.'],
[4,'Weak (non-identifying) relationship','علاقة ضعيفة','PK الابن ما يشمل PK الأب. خط متقطع.','The child\'s PK does not include the parent\'s PK. Dashed line.'],
[4,'Weak entity','الكيان الضعيف','يعتمد على الأب في الوجود، ومفتاحه مشتق من الأب.','Existence-dependent, with a PK derived from the parent.'],
[4,'Optional / Mandatory participation','مشاركة اختيارية / إجبارية','الاختيارية حدها الأدنى 0. الإجبارية 1 أو أكثر.','Optional has minimum 0. Mandatory has minimum 1 or more.'],
[4,'Relationship degree','درجة العلاقة','عدد الكيانات المشاركة: unary 1 و binary 2 و ternary 3.','Number of participating entities: unary 1, binary 2, ternary 3.'],
[4,'Recursive relationship','علاقة تكرارية','علاقة بين عناصر نفس الكيان.','A relationship between occurrences of the same entity set.'],
[4,'Associative (bridge) entity','كيان الجسر','يحول M:N إلى علاقتين 1:M، ومفتاحه من مفاتيح الأبوين.','Turns M:N into two 1:M relationships; its key comes from both parents.'],
[4,'Crow\'s Foot symbols','رموز قدم الغراب','دائرة = 0، خط = 1، رجل الغراب = كثير.','Circle = 0, bar = 1, crow\'s foot = many.'],
[4,'Steps to develop an ERD','خطوات تطوير ERD','وصف العمليات، قواعد العمل، الكيانات والعلاقات، ERD أولي، الخصائص و PK، المراجعة.','Narrative, business rules, entities and relationships, initial ERD, attributes and PKs, review.'],
[4,'Conflicting design goals','أهداف متعارضة','معايير التصميم، سرعة المعالجة، متطلبات المعلومات.','Design standards, processing speed, information requirements.'],
[5,'Normalization','التطبيع','تقييم وتصحيح الجداول لتقليل التكرار والشذوذ.','Evaluating and correcting tables to minimize redundancy and anomalies.'],
[5,'Repeating group','مجموعة متكررة','عدة قيم من نفس النوع لمفتاح واحد.','Several entries of the same type for one key occurrence.'],
[5,'1NF','الشكل الطبيعي الأول','بدون repeating groups، والـ PK محدد، وكل الخصائص تعتمد عليه.','No repeating groups, PK identified, all attributes dependent on it.'],
[5,'2NF','الشكل الطبيعي الثاني','1NF + بدون partial dependencies.','1NF plus no partial dependencies.'],
[5,'3NF','الشكل الطبيعي الثالث','2NF + بدون transitive dependencies.','2NF plus no transitive dependencies.'],
[5,'BCNF','شكل بويس-كود','كل determinant هو candidate key.','Every determinant is a candidate key.'],
[5,'4NF','الشكل الطبيعي الرابع','3NF + بدون مجموعات مستقلة من multivalued dependencies.','3NF plus no multiple sets of independent multivalued dependencies.'],
[5,'Partial dependency','اعتمادية جزئية','خاصية تعتمد على جزء من المفتاح المركب.','An attribute depends on only part of a composite key.'],
[5,'Transitive dependency','اعتمادية متعدية','خاصية غير مفتاحية تعتمد على خاصية غير مفتاحية ثانية.','A nonkey attribute depends on another nonkey attribute.'],
[5,'Fully functional dependence','اعتمادية وظيفية كاملة','تعتمد على كامل المفتاح المركب وما تعتمد على جزء منه.','Depends on the entire composite key but on no part of it.'],
[5,'Determinant','المحدِّد','أي خاصية قيمتها تحدد قيم ثانية في الصف.','Any attribute whose value determines other values within a row.'],
[5,'Prime / Nonprime attribute','خاصية مفتاحية / غير مفتاحية','Prime جزء من مفتاح. Nonprime ليست جزء من أي مفتاح.','Prime is part of a key. Nonprime is not part of any key.'],
[5,'Dependency diagram','مخطط الاعتماديات','رسم يوضح كل الاعتماديات في الجدول.','Depicts all dependencies found within a table.'],
[5,'Granularity','درجة التفصيل','مستوى التفصيل اللي يمثله الصف الواحد.','The level of detail represented by one row.'],
[5,'Surrogate key','المفتاح البديل','معرّف صناعي يولده النظام لما المفتاح الطبيعي ما يناسب.','An artificial system-generated key used when the natural key is unsuitable.'],
[5,'Multivalued dependency','اعتمادية متعددة القيم','خاصية تحدد عدة قيم لخاصية ثانية بشكل مستقل. `→→`','One attribute determines multiple values of another, independently. `→→`'],
[5,'Denormalization','إلغاء التطبيع','النزول لشكل طبيعي أقل عن قصد لتحسين الأداء، والثمن تكرار أكثر.','Deliberately producing a lower normal form for performance, at the cost of redundancy.'],
[5,'Data-modeling checklist','قائمة فحص النمذجة','قواعد العمل، التسمية، الكيانات، الخصائص، العلاقات، نموذج ER.','Business rules, naming, entities, attributes, relationships, ER model.'],
[6,'Information system','نظام المعلومات','يجمع ويخزن ويسترجع البيانات ويحولها إلى معلومات.','Provides for data collection, storage and retrieval, and turns data into information.'],
[6,'Systems analysis','تحليل النظم','يحدد الحاجة لنظام معلومات ومداه.','Establishes the need for and extent of an information system.'],
[6,'Systems development','تطوير النظم','عملية إنشاء نظام المعلومات.','The process of creating an information system.'],
[6,'SDLC phases','مراحل SDLC','Planning ثم Analysis ثم Detailed systems design ثم Implementation ثم Maintenance.','Planning, analysis, detailed systems design, implementation, maintenance.'],
[6,'DBLC phases','مراحل DBLC','Initial study ثم Design ثم Implementation and loading ثم Testing and evaluation ثم Operation ثم Maintenance and evolution.','Initial study, design, implementation and loading, testing and evaluation, operation, maintenance and evolution.'],
[6,'Corrective / Adaptive / Perfective','أنواع الصيانة','تصليح أخطاء / تكيف مع البيئة / تحسين.','Fix errors / adapt to a changed environment / enhance.'],
[6,'CASE','هندسة النظم بمساعدة الحاسب','أدوات تؤتمت التصميم والتطوير.','Tools that automate design and development tasks.'],
[6,'Scope / Boundaries','النطاق / الحدود','النطاق: مدى التصميم. الحدود: قيود خارجية على النظام.','Scope: extent of the design. Boundaries: limits external to the system.'],
[6,'Full / Differential / Log backup','أنواع النسخ الاحتياطي','كامل / التغييرات من آخر full / العمليات من آخر backup.','Everything / changes since last full / transactions since last backup.'],
[6,'Virtualization','المحاكاة الافتراضية','تمثيل منطقي للموارد مستقل عن الأجهزة الفعلية.','Logical representations of resources, independent of physical ones.'],
[6,'Conceptual design','التصميم المفاهيمي','نموذج مجرد مستقل عن الـ DBMS والعتاد. أربع خطوات.','An abstract model independent of DBMS and hardware. Four steps.'],
[6,'Logical design','التصميم المنطقي','تحويل المفاهيمي إلى نموذج بيانات محدد. يعتمد على الـ DBMS.','Maps the conceptual design to a specific data model. DBMS-dependent.'],
[6,'Physical design','التصميم الفيزيائي','تحديد التخزين والوصول والأمان والأداء. يعتمد على العتاد.','Decides storage, access, security and performance. Hardware-dependent.'],
[6,'Minimal data rule','قاعدة الحد الأدنى','كل ما نحتاجه موجود، وكل الموجود نحتاجه.','All that is needed is there, and all that is there is needed.'],
[6,'Module','الوحدة','جزء من نظام المعلومات يؤدي وظيفة محددة.','An information system component that handles a specific function.'],
[6,'Database fragment','جزء قاعدة البيانات','جزء مخزن في موقع معين.','A subset of a database stored at a given location.'],
[6,'DBMS selection factors','عوامل اختيار DBMS','التكلفة، المزايا والأدوات، النموذج، قابلية النقل، متطلبات العتاد.','Cost, features and tools, underlying model, portability, hardware requirements.'],
[6,'Database role','دور قاعدة البيانات','مجموعة صلاحيات تنعطى كوحدة لمستخدم أو مجموعة.','A set of privileges assigned as a unit to a user or group.'],
[6,'Seek time','وقت البحث','التأخير في تحديد موقع البيانات على القرص.','The delay in locating data on disk.'],
[6,'Top-down / Bottom-up','من الأعلى / من الأسفل','Top-down: الكيانات أولا. Bottom-up: الخصائص أولا.','Top-down: entities first. Bottom-up: attributes first.'],
[6,'Centralized / Decentralized design','تصميم مركزي / لا مركزي','المركزي للصغير والبسيط. اللا مركزي للكبير والمعقد ويحتاج aggregation.','Centralized suits small, simple databases. Decentralized suits large, complex ones and needs aggregation.']
];
let CS=null;
function CARDS(main,lecN){
  const box=document.createElement('div');box.className='qz';main.replaceChildren(box);
  const known=new Set(store.get('known',[])),id=c=>c[0]+c[1];
  const build=(l,only)=>{CS={from:lecN,l,only,q:DECK.filter(c=>(!l||c[0]===l)&&(!only||!known.has(id(c)))),i:0,b:0}};
  if(!CS||CS.from!==lecN)build(lecN,0);
  const all=()=>DECK.filter(c=>!CS.l||c[0]===CS.l);
  const draw=()=>{const A=all(),k=A.filter(c=>known.has(id(c))).length,c=CS.q[CS.i];
    put(box,`<h1>${t('فلاش كاردز','Flashcards')}</h1>${lecChips(CS.l,'l')}${seg([['كل البطاقات','All cards'],['اللي ما حفظتها','Not learned yet']],CS.only,'k')}<div class="stp"><span>${t(`حفظت ${k} من ${A.length}`,`Learned ${k} of ${A.length}`)}</span><span>${c?`<bdi>${CS.i+1} / ${CS.q.length}</bdi>`:''}</span></div><span class="bar"><i style="width:${k/A.length*100}%"></i></span>`+
     (c?`<div role="button" tabindex="0" class="fc ${CS.b?'bk':''}" data-act="flip">${CS.b?`<span>${md(t(c[3],c[4]))}</span><small>${md(t(c[1]+' · '+c[2],c[1]))}</small>`:`<strong dir="ltr">${c[1]}</strong>${LANG==='ar'?`<span>${c[2]}</span>`:''}<small>${t('اضغط البطاقة لتشوف التعريف','Tap the card to see the definition')}</small>`}</div>
     <div class="btns"><button type="button" class="btn" data-act="no">${t('أراجعها بعدين','Review later')}</button><button type="button" class="btn p" data-act="yes">${t('حفظتها','Learned')}</button><button type="button" class="btn" data-act="shuf">${t('خلط','Shuffle')}</button></div>`
     :`<div class="out">${CS.q.length?t('خلصت هذي المجموعة.','You finished this set.'):t('ما فيه بطاقات هنا، كلها محفوظة.','No cards here; all are learned.')}</div><div class="btns"><button type="button" class="btn p" data-act="again">${t('ابدأ من جديد','Start over')}</button></div>`))};
  const act=a=>{const c=CS.q[CS.i];
    if(a==='flip')CS.b=1-CS.b;
    else if(a==='yes'||a==='no'){if(!c)return;a==='yes'?known.add(id(c)):known.delete(id(c));store.set('known',[...known]);CS.i++;CS.b=0}
    else if(a==='shuf'){CS.q=shuf(CS.q);CS.i=0;CS.b=0}
    else if(a==='again')build(CS.l,0);
    draw();const f=box.querySelector('.fc');if(f&&a)f.focus({preventScroll:true})};
  box.addEventListener('click',e=>{if(e.target.closest('abbr'))return;const b=e.target.closest('[data-act],[data-l],[data-k]:not(abbr)');if(!b)return;const d=b.dataset;
    if(d.l!==undefined){build(+d.l,CS.only);draw()}else if(d.k!==undefined){build(CS.l,+d.k);draw()}else act(d.act)});
  box.addEventListener('keydown',e=>{if(e.target.classList.contains('fc')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();act('flip')}});
  draw();
}
function TERMS(main){
  const box=document.createElement('div');box.className='wrap';main.replaceChildren(box);let q='';
  const nm=s=>s.toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه');
  box.innerHTML=`<h1>${t('الاختصارات والمصطلحات','Abbreviations and terms')}</h1><p>${t('كل اختصار في المنهج: إيش هو وإيش معناه. وتحته قاموس المصطلحات.','Every abbreviation in the course with its full form, followed by a glossary.')}</p><input class="fld" type="search" placeholder="${t('ابحث: DBMS، مفتاح، …','Search: DBMS, key, …')}" aria-label="${t('بحث','Search')}"><div class="res"></div>`;
  const draw=()=>{const f=(...x)=>!q||nm(x.join(' ')).includes(q);
    const A=Object.entries(ABBR).filter(([k,v])=>f(k,...v)),G=DECK.filter(c=>f(...c.slice(1)));
    box.querySelector('.res').innerHTML=(A.length?`<h2>${t('الاختصارات','Abbreviations')} (${A.length})</h2>`+cmp([['الاختصار','Abbreviation'],['الاسم الكامل','Stands for'],['المعنى','Meaning in Arabic']],A.map(([k,v])=>[`<bdi>${k}</bdi>`,`<bdi>${v[0]}</bdi>`,v[1]])):'')+
     (G.length?`<h2>${t('قاموس المصطلحات','Glossary')} (${G.length})</h2>`+cmp([['المصطلح','Term'],['التعريف','Definition'],['المحاضرة','Lecture']],G.map(c=>[LANG==='ar'?`<bdi>${c[1]}</bdi><br><small>${c[2]}</small>`:c[1],[c[3],c[4]],`<a href="#lec-${c[0]}">${c[0]}</a>`])):'')+
     (A.length+G.length?'':`<p>${t('ما لقيت نتيجة. جرّب كلمة ثانية.','Nothing found. Try another word.')}</p>`)};
  box.querySelector('.fld').addEventListener('input',e=>{q=nm(e.target.value.trim());draw()});draw();
}
