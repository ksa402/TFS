// Question bank. [chapter, qAr, qEn, options (correct one first; string or [ar,en]) or 'T'/'F', whyAr, whyEn]
const BANK=[
// ---- 1
[1,'طالب غيّر درجته بدون إذن. أي هدف من CIA انخرق؟','A student changes a grade without permission. Which CIA goal is broken?',['Integrity','Confidentiality','Availability','Accountability'],'التعديل غير المصرح = integrity.','Unauthorized change = integrity.'],
[1,'الموقع طاح يوم النتائج. أي هدف؟','The portal is down on results day. Which goal?',['Availability','Integrity','Confidentiality','Authenticity'],'الخدمة ما كانت متاحة.','The service was not accessible.'],
[1,'أي مفهومين ينضافون على CIA؟','Which two concepts are added to CIA?',['Authenticity and accountability','Authorization and auditing','Assurance and evaluation','Privacy and safety'],'يصيرون خمسة.','Making five.'],
[1,'أثر الاختراق كان **Serious**. وش المستوى؟','The impact of a breach is **serious**. Which level?',['Moderate','Low','High','Extreme'],'Low = limited، و High = severe.','Low = limited, High = severe.'],
[1,'أي هجوم **passive**؟','Which attack is **passive**?',['Traffic analysis','Replay','Masquerade','Denial of service'],'يتعلم بدون ما يغير شيء.','It learns without changing anything.'],
[1,'الهجوم passive صعب كشفه، فنركز على **منعه**.','Passive attacks are hard to detect, so we focus on **prevention**.','T','والتشفير هو الأداة غالبا.','Usually by encryption.'],
[1,'الهجوم active سهل منعه بالكامل.','Active attacks are easy to prevent completely.','F','صعب منعه، فنركز على الكشف والتعافي.','Hard to prevent, so we detect and recover.'],
[1,'«احتمال إن تهديد معين يستغل ضعف معين بنتيجة ضارة» هذا تعريف:','"The probability that a threat exploits a vulnerability with a harmful result" defines:',['Risk','Threat','Attack','Countermeasure'],'الخطر = تهديد + ضعف + احتمال.','Risk joins threat, vulnerability and probability.'],
[1,'نظام **Leaky** يعني فقد:','A **leaky** system has lost:',['Confidentiality','Integrity','Availability','Accountability'],'Corrupted = سلامة، Unavailable = توافر.','Corrupted = integrity; unavailable = availability.'],
[1,'أي نتيجة تهديد سببها exposure و interception و inference و intrusion؟','Which consequence comes from exposure, interception, inference and intrusion?',['Unauthorized disclosure','Deception','Disruption','Usurpation'],'كلها كشف معلومات.','All disclose information.'],
[1,'كم مجال متطلبات في FIPS 200؟','How many security areas are in FIPS 200?',['17','13','7','27000'],'و13 هي مبادئ التصميم.','13 is the number of design principles.'],
[1,'جدار يمنع كل شيء ما له قاعدة. أي مبدأ؟','A firewall blocks whatever has no rule. Which principle?',['Fail-safe defaults','Open design','Least astonishment','Isolation'],'الافتراضي هو المنع.','The default is deny.'],
[1,'الأمان لازم يعتمد على سرية **التصميم**.','Security should depend on keeping the **design** secret.','F','Open design: السر هو المفتاح.','Open design: only the key is secret.'],
[1,'في attack tree، عقدة **AND** تعني:','In an attack tree an **AND**-node means:',[['لازم تتحقق كل الفروع','All subgoals must be achieved'],['يكفي فرع واحد','One subgoal is enough'],['الهجوم مستحيل','The attack is impossible'],['الهجوم من الداخل','The attack is from inside']],'و OR يكفي واحد.','OR needs only one.'],
[1,'أي وحدة **مو** من أسطح الهجوم الثلاثة؟','Which is **not** one of the three attack surfaces?',['Financial','Network','Software','Human'],'Network و Software و Human.','Network, software and human.'],
[1,'ترتيب إجراءات التنفيذ الأربعة؟','The four implementation actions in order?',['Prevention, detection, response, recovery','Policy, prevention, assurance, recovery','Detection, prevention, recovery, response','Plan, do, check, act'],'قبل وأثناء وبعد الهجوم.','Before, during and after an attack.'],
// ---- 2
[2,'أي معيار فيه **متطلبات** الـ ISMS؟','Which standard holds the ISMS **requirements**?',['ISO 27001','ISO 27002','ISO 27005','ISO 27000'],'27002 ضوابط و27005 مخاطر.','27002 is controls, 27005 is risk.'],
[2,'أي معيار خاص بإدارة **المخاطر**؟','Which standard covers **risk** management?',['ISO 27005','ISO 27001','ISO 27004','ISO 27006'],'حل محل ISO 13335-3/4.','It replaced ISO 13335-3/4.'],
[2,'تقييم المخاطر يصير في أي مرحلة من PDCA؟','In which PDCA stage is risk assessment done?',['Plan','Do','Check','Act'],'ثم Do ينفذ الخطة.','Do then implements it.'],
[2,'دورة PDCA تنتهي بعد أول تطبيق ناجح.','The PDCA cycle ends after the first success.','F','ما تنتهي، التهديدات تتغير.','It never ends; threats change.'],
[2,'أي نهج توصي به ISO 13335 لأغلب المؤسسات؟','Which approach does ISO 13335 recommend for most organizations?',['Combined','Baseline','Informal','Detailed'],'يعطي حماية أساسية مبكرة.','It gives early basic protection.'],
[2,'أكبر عيب في النهج **informal**؟','The main weakness of the **informal** approach?',[['متأثر برأي المقيّم','Skewed by the assessor\'s views'],['غالي جدا','Very expensive'],['مطلوب قانونيا','Legally required'],['بطيء جدا','Very slow']],'ممكن يفوّت مخاطر.','It may miss risks.'],
[2,'كم خطر متبقي **نقبل**؟ هذا تعريف:','How much residual risk will we **accept**? This is:',['Risk appetite','Risk profile','Risk transfer','Criticality'],'Risk profile = كم نحن معرضين.','Risk profile is how exposed we are.'],
[2,'الأشخاص ينحسبون من الأصول (assets).','People count as assets.','T','ملموس وغير ملموس، ومنهم الناس.','Tangible and intangible, including people.'],
[2,'ضعف بدون تهديد قادر على استغلاله:','A vulnerability with no capable threat:',[['ما يسبب ضرر','Causes no harm'],['يصير Extreme','Becomes extreme'],['ينتقل للتأمين','Is transferred'],['يصير هجوم','Is an attack']],'الخطر يطلع لما يلتقون.','Risk appears when they meet.'],
[2,'Likely × Major في مصفوفة السلايدات؟','Likely × Major in the slides\' matrix?',['Extreme','High','Medium','Low'],'مثل التصيد وكشف السجلات.','As with phishing and exposed records.'],
[2,'أعلى درجة في مقياس consequence؟','The top of the consequence scale?',['Doomsday','Catastrophic','Almost Certain','Major'],'ست درجات، و Almost Certain للاحتمال.','Six points; Almost Certain is a likelihood.'],
[2,'شراء تأمين سيبراني هو:','Buying cyber insurance is:',['Risk transfer','Risk avoidance','Risk acceptance','Reduce likelihood'],'مشاركة الخطر مع طرف ثالث.','Sharing it with a third party.'],
[2,'النسخ الاحتياطي خارج الموقع يقلل:','Off-site backup reduces:',['Consequence','Likelihood','Threat sources','Risk appetite'],'ما يمنع الحادث، يخفف أثره.','It does not prevent; it softens.'],
[2,'سياسات كلمات المرور تقلل:','Password policies reduce:',['Likelihood','Consequence','Assets','Nothing'],'تصعب الاستغلال.','They make exploitation harder.'],
[2,'Risk transfer يقلل الخطر نفسه.','Risk transfer reduces the underlying risk.','F','يغير مين يتحمله بس.','It only changes who carries it.'],
[2,'سجل المخاطر مرتب:','The risk register is sorted:',[['من الأعلى للأقل','Highest to lowest'],['أبجديا','Alphabetically'],['حسب التكلفة','By cost'],['حسب التاريخ','By date']],'عشان الإدارة تبدأ بالأهم.','So management starts with the worst.'],
// ---- 3
[3,'«وش مسموح لك؟» هذا سؤال:','"What may you do?" is the question of:',['Authorization','Authentication','Audit','Identification'],'Authentication = مين أنت.','Authentication asks who you are.'],
[3,'مين يقرر الصلاحيات في **DAC**؟','Who decides access in **DAC**?',[['المالك','The owner'],['النظام','The system'],['الدور','The role'],['البيئة','The environment']],'برغبته ويقدر يمررها.','At their discretion.'],
[3,'أي نموذج يقارن **labels** بـ **clearances**؟','Which model compares **labels** with **clearances**?',['Mandatory (MAC)','Discretionary (DAC)','Role-Based (RBAC)','Attribute-Based (ABAC)'],'والنظام هو اللي يفرض.','The system enforces it.'],
[3,'الاختبار يفتح بس في وقته ومن شبكة الكلية. أي نموذج؟','An exam opens only in its window and on campus. Which model?',['ABAC','DAC','MAC','RBAC'],'الوحيد اللي يقرأ البيئة.','The only one that reads the environment.'],
[3,'ACL يمثل من مصفوفة الوصول:','In the access matrix an ACL is:',[['عمود','A column'],['صف','A row'],['خلية','A cell'],['القطر','The diagonal']],'والصف = capability.','A row is a capability list.'],
[3,'أي سؤال **سهل** مع capability tickets؟','Which question is **easy** with capability tickets?',[['وش يقدر يوصل له هذا المستخدم؟','What can this user reach?'],['مين يقدر يوصل لهذا الملف؟','Who can access this file?'],['متى انشأ الملف؟','When was the file made?'],['وين الملف؟','Where is the file?']],'لأنها حسب الفاعل.','They are organized by subject.'],
[3,'كم بت حماية لكل ملف في UNIX؟','How many protection bits per UNIX file?',['12','9','16','8'],'9 للصلاحيات + 3 خاصة.','9 permission bits + 3 special.'],
[3,'<bdi>chmod 754</bdi>: وش صلاحية **others**؟','<bdi>chmod 754</bdi>: what do **others** get?',[['قراءة فقط','Read only'],['قراءة وتنفيذ','Read and execute'],['كل شيء','Everything'],['ولا شيء','Nothing']],'4 = r.','4 = r.'],
[3,'أي بت يخلي البرنامج يشتغل بهوية **مالك الملف**؟','Which bit runs a program as the **file owner**?',['SetUID','Sticky','SetGID','Execute'],'وخطر لو المالك superuser.','Risky when the owner is the superuser.'],
[3,'في مجلد مشترك، **Sticky bit** يعني:','In a shared directory the **sticky bit** means:',[['بس المالك يحذف ملفه','Only a file\'s owner can delete it'],['ما أحد يقرأ','Nobody can read'],['كل الملفات للـ group','Files join the group'],['المجلد مشفر','The directory is encrypted']],'مثل /tmp.','As in /tmp.'],
[3,'user:sara لها rw- والـ mask هو r--. وش الفعلي؟','user:sara has rw- and the mask is r--. Effective?',['r--','rw-','---','-w-'],'الـ mask يحدد السقف.','The mask is a ceiling.'],
[3,'أي نموذج RBAC فيه hierarchies **و** constraints؟','Which RBAC model has hierarchies **and** constraints?',['RBAC3','RBAC1','RBAC2','RBAC0'],'RBAC1 هرمية، RBAC2 قيود.','RBAC1 hierarchy, RBAC2 constraints.'],
[3,'نفس الشخص ما يصير طالب شراء ومعتمد. أي قيد؟','One person cannot be requester and approver. Which constraint?',['Mutually exclusive roles','Cardinality','Prerequisite','Session'],'Separation of duties.','Separation of duties.'],
[3,'«رئيس قسم واحد فقط» مثال على:','"Only one department head" is an example of:',['Cardinality','Prerequisite','Mutually exclusive roles','Hierarchy'],'حد أقصى للعدد.','A maximum number.'],
[3,'Session في RBAC هي ربط **مؤقت** بالأدوار المفعلة.','An RBAC session is a **temporary** mapping to active roles.','T','يحقق least privilege.','It gives least privilege.'],
// ---- 4
[4,'كم بُعد لسهولة الاستخدام؟','How many dimensions does usability have?',['5','3','4','7'],'الـ 5 Es.','The 5 Es.'],
[4,'«كم بسرعة وكم جهد؟» أي بُعد؟','"How quickly, how much effort?" is:',['Efficient','Effective','Engaging','Easy to learn'],'Effective = توصل للهدف.','Effective = reaches the goal.'],
[4,'زر «تراجع» ورسائل خطأ واضحة تخدم:','Undo and clear error messages serve:',['Error tolerant','Engaging','Efficient','Effective'],'تمنع الخطأ وتساعدك ترجع.','They prevent and recover from errors.'],
[4,'Desire path هو خطأ من المستخدم.','A desire path is the user\'s failure.','F','هو **قياس** لتكلفة الطريق الرسمي.','It **measures** the cost of the paved path.'],
[4,'سياسة أشد من اللازم غالبا تعطي:','An overly strict policy usually gives:',[['أمان فعلي أضعف','Weaker real security'],['أمان أعلى دائما','Always stronger security'],['سهولة أكثر','More usability'],['ما تغير شيء','No change']],'الناس تلقى حلول التفافية.','Users find workarounds.'],
[4,'أي مبدأ يقول الضوابط لازم تكون سهلة الاستخدام الصحيح؟','Which principle says controls must be easy to use correctly?',['Psychological acceptability','Complete mediation','Open design','Layering'],'من مبادئ شابتر 1.','One of Chapter 1\'s principles.'],
[4,'مين صمم PGP وسنة كم؟','Who created PGP and when?',['Phil Zimmermann, 1991','NIST, 1985','RSA, 1977','IBM, 1991'],'و PEM سنة 1985.','PEM dates from 1985.'],
[4,'نموذج الثقة في **PGP**؟','The trust model of **PGP**?',['Web of trust','A single CA','Any recognised CA','No trust needed'],'لامركزي.','Decentralized.'],
[4,'ليش PEM ما انتشر؟','Why did PEM never catch on?',[['CA واحد مركزي','A single central CA'],['تشفير ضعيف','Weak cryptography'],['سعره','Its price'],['ما يدعم الإنجليزي','No English support']],'النموذج صارم.','The model was rigid.'],
[4,'أي وحد مدمج في أغلب برامج البريد؟','Which is built into most mail clients?',['S/MIME','PGP','PEM','PACE'],'Outlook و Apple Mail.','Outlook and Apple Mail.'],
[4,'فشل البريد المشفر كان بسبب:','Encrypted email struggled because of:',[['سهولة الاستخدام','Usability'],['الرياضيات','The mathematics'],['سرعة الإنترنت','Internet speed'],['القوانين','The law']],'التشفير نفسه سليم.','The cryptography is sound.'],
[4,'أي وسيلة = ضغط نقاط على صورة؟','Clicking points on a picture is:',['PassPoints','Passphrase','PIN','Token'],'كلمة مرور رسومية.','A graphical password.'],
[4,'دائرة السماح **أصغر** في PassPoints تعني:','A **smaller** tolerance ring in PassPoints means:',[['أمان أعلى وسهولة أقل','More security, less usability'],['أمان أقل وسهولة أكثر','Less security, more usability'],['الاثنين أعلى','More of both'],['ما تفرق','No difference']],'المفاضلة كلها في رقم.','The trade-off in one number.'],
[4,'ضعف **cognitive passwords**؟','The weakness of **cognitive passwords**?',[['القريبين منك يعرفون الجواب','People close to you know the answers'],['تحتاج جهاز','They need a device'],['طويلة جدا','They are too long'],['ما تنخزن','They cannot be stored']],'مو للأمان العالي.','Not for high security.'],
[4,'Key space لـ passphrase طويلة أكبر من 8 حروف.','A long passphrase has a larger key space than 8 letters.','T','26^20 مقابل 26^8.','26^20 versus 26^8.'],
// ---- 5
[5,'Physical security تسمى أيضا:','Physical security is also called:',['Infrastructure security','Facilities security','Logical security','Network security'],'Premises = facilities.','Premises = facilities security.'],
[5,'أي تهديدات **الأصعب**؟','Which threats are the **hardest**?',['Human-caused','Environmental','Technical','Natural'],'الإنسان يتكيف.','People adapt.'],
[5,'أي كارثة عندها أكبر ضرر محتمل وبدون إنذار؟','Which disaster has the greatest potential damage and no warning?',['Earthquake','Hurricane','Tornado','Flood'],'الزلزال.','Earthquake.'],
[5,'الرطوبة الآمنة؟','The safe humidity range?',['40–60%','10–32%','60–80%','20–40%'],'و10–32 هي الحرارة بالمئوي.','10–32 is the temperature in °C.'],
[5,'رطوبة **منخفضة** تسبب:','**Low** humidity causes:',['Static electricity','Condensation','Corrosion','Flooding'],'العالية = تكثف وتآكل.','High causes condensation and corrosion.'],
[5,'وش أثر **overvoltage**؟','The effect of **overvoltage**?',[['يحرق العتاد','Destroys hardware'],['انقطاع مؤقت فقط','A brief interruption only'],['أخطاء منطقية فقط','Logical errors only'],['ولا شيء','Nothing']],'Undervoltage يوقف الخدمة.','Undervoltage interrupts service.'],
[5,'EMI تسبب:','EMI causes:',['Logical errors','Fire','Thermal shock','Theft'],'إشارات دخيلة.','Spurious signals.'],
[5,'تعدين العملات على سيرفر الكلية هو:','Mining cryptocurrency on college servers is:',['Theft of services','Vandalism','Eavesdropping','Overvoltage'],'ما انسحب شيء، فما ينتبه أحد.','Nothing is removed, so it is missed.'],
[5,'انقطاع كهرباء **ساعات**. وش تحتاج؟','A power cut lasting **hours** needs:',['A generator','A UPS only','A surge filter','A hot site'],'UPS للدقائق.','A UPS covers minutes.'],
[5,'أهم عنصر في التعافي؟','The essential element of recovery?',['Redundancy','Encryption','Insurance','Shielding'],'نسخة خارج الموقع.','Data mirrored off-site.'],
[5,'Redundancy ترجع **سرية** بيانات تسربت.','Redundancy restores the **confidentiality** of leaked data.','F','ترجع البيانات بس.','It only recovers data.'],
[5,'أي خيار أسرع وأغلى؟','Which option is fastest and costliest?',['Hot site','Batch remote backup','Tape archive','Cabinet copy'],'نسخة جاهزة تشتغل.','A ready copy.'],
[5,'PIV معرف في:','PIV is defined by:',['FIPS 201','FIPS 199','FIPS 200','FIPS 197'],'NIST.','By NIST.'],
[5,'أضعف آليات PIV؟','The weakest PIV mechanisms?',['VIS and CHUID','PKI and BIO-A','PKI and CAK','BIO and BIO-A'],'نظر أو رقم ينقرأ.','A glance or a readable number.'],
[5,'منطقة **Exclusion** تحتاج:','An **exclusion** area needs:',[['بطاقة + PIN + بصمة','Card + PIN + biometric'],['بطاقة فقط','Card only'],['بطاقة + PIN','Card + PIN'],['PIN فقط','PIN only']],'ثلاث عوامل.','Three factors.'],
[5,'شخص مسجل دخول من الداخل وهو ما دخل المبنى. وش كشفه؟','Someone is logged in on site but never entered the building. What reveals it?',['Physical-logical integration','A UPS','Humidity sensors','Antivirus'],'كل حدث لوحده طبيعي.','Each event alone looks normal.'],
// ---- 6
[6,'اسم المستخدم يمثل خطوة:','A username is the step of:',['Identification','Verification','Authorization','Audit'],'وكلمة المرور = verification.','The password is verification.'],
[6,'أي وحدة **MFA** فعلا؟','Which is really **MFA**?',['Card + PIN','Password + PIN','Two passwords','Fingerprint + face'],'have + know.','have + know.'],
[6,'طريقة الكتابة على الكيبورد من نوع:','Typing rhythm is something you:',['do','know','have','are'],'سلوكي.','Behavioural.'],
[6,'رصد الدرجات (level 3) يحتاج:','Grade entry (level 3) requires:',['MFA','A single factor','No authentication','In-person registration only'],'و level 4 يزيد الحضور.','Level 4 adds in-person registration.'],
[6,'النظام يفك تشفير كلمة المرور المخزنة عشان يقارن.','The system decrypts the stored password to compare.','F','يعيد حساب الـ hash.','It recomputes the hash.'],
[6,'الـ salt لازم يكون سري.','The salt must be secret.','F','ينخزن مكشوف، وظيفته يخلي كل hash مختلف.','It is stored in plain view.'],
[6,'وش يبطل **rainbow table**؟','What defeats a **rainbow table**?',['Salt','Account lockout','CAPTCHA','A long username'],'يحتاج جدول لكل salt.','Each salt needs its own table.'],
[6,'كلمة مرور **وحدة** على آلاف الحسابات:','**One** password on thousands of accounts:',['Popular password attack','Specific account attack','Offline dictionary attack','Workstation hijacking'],'يتجنب القفل.','It avoids lockout.'],
[6,'القفل بعد محاولات فاشلة يوقف الهجوم offline.','Account lockout stops offline attacks.','F','المهاجم معه نسخة على جهازه.','The attacker has their own copy.'],
[6,'أي دالة **بطيئة عمدا**؟','Which function is **slow by design**?',['bcrypt','MD5','SHA-1','DES'],'وتزيد cost مع الوقت.','With a tunable cost.'],
[6,'رفض كلمة ضعيفة **وقت إنشائها**:','Rejecting a weak password **at creation**:',['Proactive checking','Reactive checking','Account lockout','Salting'],'Reactive يفحص بعدين.','Reactive runs later.'],
[6,'أي بطاقة فيها **تخزين فقط**؟','Which card has **storage only**?',['Memory card','Smart card','Smart token','eID'],'الشريط المغناطيسي.','The magnetic stripe.'],
[6,'فائدة **PACE**؟','What does **PACE** do?',[['يمنع قراءة الشريحة بدون إذن','Stops the chip being read without consent'],['يسرع القراءة','Speeds up reading'],['يخزن كلمات المرور','Stores passwords'],['يولد بصمة','Creates a fingerprint']],'ضد القراءة الخفية.','Against silent skimming.'],
[6,'**FAR** يعني:','**FAR** means:',[['قبول منتحل بالغلط','Wrongly accepting an impostor'],['رفض صاحب الحق','Wrongly rejecting a genuine user'],['نقطة التساوي','The equal point'],['سرعة الجهاز','Device speed']],'الرفض = FRR.','Rejection is FRR.'],
[6,'البنك يفضل:','A bank prefers:',['Low FAR','Low FRR','High FAR','High EER'],'أمان قبل الراحة.','Security over convenience.'],
[6,'وش يهزم **replay attack**؟','What defeats a **replay attack**?',['Challenge-response','A longer password','Salting','Shadow files'],'كل تحدي جديد.','Every challenge is fresh.'],
// ---- 7
[7,'تحصين النظام يبدأ من:','Hardening starts from:',[['الطبقات التحتية','The lower layers'],['التطبيقات','The applications'],['المستخدم','The user'],['المتصفح','The browser']],'كل طبقة تثق باللي تحتها.','Each layer trusts those below.'],
[7,'استراتيجيات ASD الأربع تمنع حوالي:','The ASD top four would prevent about:',['85%','50%','25%','100%'],'أكثر من 85%.','Over 85%.'],
[7,'أي وحدة **مو** من أربع ASD؟','Which is **not** in the ASD top four?',['Biometric login','Patch promptly','Whitelist applications','Restrict admin privileges'],'الرابعة defense in depth.','The fourth is defense in depth.'],
[7,'أول خطوة في تحصين النظام؟','The first hardening step?',['Install and patch','Test','Install extra tools','Configure users'],'على شبكة معزولة.','On an isolated network.'],
[7,'تعطيل الخدمة أفضل من عدم تثبيتها.','Disabling a service beats never installing it.','F','المعطلة ممكن تنشغل بصمت.','It can be re-enabled silently.'],
[7,'Logging يعتبر ضابط:','Logging is a control that is:',['Reactive','Preventive','Physical','Mandatory'],'يقول لك بعد ما يصير.','It tells you afterwards.'],
[7,'الاحتفاظ بسجلات الخريجين عشرات السنين:','Keeping transcripts for decades is:',['Archive','Backup','Logging','Snapshot'],'النسخ للاسترجاع القريب.','Backup is for recovery.'],
[7,'مهاجم عنده حساب عادي ويرفع صلاحياته:','An attacker with an account raises privileges:',['Local exploit','Remote exploit','Phishing','VM escape'],'الوصول موجود أصلا.','Access already exists.'],
[7,'مين يقدر يكسر **chroot jail** بسهولة؟','Who can easily escape a **chroot jail**?',['A root process','A guest user','A read-only process','A client'],'لا تشغلها بـ root.','Never run it as root.'],
[7,'وين الحسابات **المركزية** في Windows؟','Where are Windows accounts managed **centrally**?',['Active Directory','SAM','Registry','UAC'],'SAM محلي.','SAM is local.'],
[7,'Integrity levels تمنع:','Integrity levels prevent:',[['الكتابة لمستوى أعلى','Writing up to a higher level'],['القراءة نهائيا','All reading'],['الإقلاع','Booting'],['التحديث','Patching']],'المتصفح منخفض.','A browser runs low.'],
[7,'أي hypervisor فيه طبقات **أقل** وأأمن؟','Which hypervisor has **fewer** layers and is safer?',['Native','Hosted','Application','Container'],'مباشرة على العتاد.','Directly on hardware.'],
[7,'VM escape يعني:','VM escape means:',[['ضيف يخترق الـ hypervisor','A guest breaks out through the hypervisor'],['حذف VM','Deleting a VM'],['نسخ snapshot','Copying a snapshot'],['إيقاف الجهاز','Shutting down']],'أسوأ سيناريو.','The worst case.'],
[7,'أسرع طريقة لإصلاح جهاز معمل مصاب؟','The best fix for an infected lab PC?',['Re-image it','Clean it by hand','Ignore it','Reset the password'],'20 دقيقة ومضمونة.','20 minutes and certain.'],
// ---- 8
[8,'في التشفير المتماثل:','In symmetric encryption:',[['نفس المفتاح للتشفير والفك','The same key encrypts and decrypts'],['مفتاح عام وخاص','There is a public and private key'],['بدون مفتاح','There is no key'],['الخوارزمية سرية','The algorithm is secret']],'المفتاح مشترك.','The key is shared.'],
[8,'أي هجوم تحليل **أصعب** على المهاجم؟','Which cryptanalysis is **hardest** for the attacker?',['Ciphertext only','Known plaintext','Chosen plaintext','Chosen ciphertext'],'معلوماته أقل شيء.','It has the least information.'],
[8,'Brute force ينجح **بالمتوسط** بعد:','On **average**, brute force succeeds after:',[['نص المفاتيح','Half the keys'],['كل المفاتيح','All the keys'],['مفتاح واحد','One key'],['ربع المفاتيح','A quarter']],'النصف.','Half.'],
[8,'مفتاح DES طوله:','The DES key length is:',['56 bits','64 bits','128 bits','168 bits'],'64 هو البلوك.','64 is the block.'],
[8,'ترتيب 3DES؟','The order in 3DES?',['Encrypt, decrypt, encrypt','Encrypt, encrypt, encrypt','Decrypt, encrypt, decrypt','Hash, sign, encrypt'],'للتوافق مع DES.','For DES compatibility.'],
[8,'بلوك AES:','The AES block is:',[['128 بت دائما','Always 128 bits'],['حسب المفتاح','Same as the key'],['64 بت','64 bits'],['256 بت','256 bits']],'المفتاح هو اللي يتغير.','Only the key size varies.'],
[8,'AES-256 فيه كم جولة؟','How many rounds in AES-256?',['14','10','12','16'],'10 و12 و14.','10, 12, 14.'],
[8,'إعادة استخدام keystream في stream cipher آمنة.','Reusing a stream cipher keystream is safe.','F','المفتاح ينلغي ويبقى p1⊕p2.','The key cancels: p1⊕p2.'],
[8,'أي وضع **يسرب الأنماط**؟','Which mode **leaks patterns**?',['ECB','CBC','CTR','GCM'],'نفس البلوك = نفس الناتج.','Equal blocks look equal.'],
[8,'الفرق بين MAC (التحقق) و hash؟','How does a MAC differ from a hash?',[['يحتاج مفتاح سري','It needs a secret key'],['أطول','It is longer'],['ينعكس','It is reversible'],['يخفي الرسالة','It hides the message']],'فيثبت الأصالة.','So it proves authenticity.'],
[8,'«ما تلقى **أي** مدخلين بنفس الـ hash»:','"Cannot find **any** two inputs with the same hash":',['Collision resistant','Pre-image resistant','Second pre-image resistant','Fixed output'],'الأصعب تحقيقا.','The hardest to satisfy.'],
[8,'Hash طوله 256 بت يعطي مقاومة collision:','A 256-bit hash gives collision strength of:',['128 bits','256 bits','64 bits','512 bits'],'n/2.','n/2.'],
[8,'سارة توقع رسالة. أي مفتاح تستخدم؟','Sara signs a message. Which key?',[['مفتاحها الخاص','Her private key'],['مفتاحها العام','Her public key'],['مفتاح المستلم العام','The receiver\'s public key'],['مفتاح مشترك','A shared key']],'والكل يتحقق بالعام.','Anyone verifies with the public key.'],
[8,'أي خوارزمية **تبادل مفتاح فقط**؟','Which is for **key exchange only**?',['Diffie-Hellman','RSA','DSS','ECC'],'DSS توقيع فقط.','DSS is signatures only.'],
[8,'مين يوقع شهادة X.509؟','Who signs an X.509 certificate?',['The CA','The owner','The browser','The user'],'تربط الهوية بالمفتاح.','It binds identity to key.'],
[8,'في digital envelope، البيانات الكبيرة تتشفر بـ:','In a digital envelope the bulk data is encrypted with:',['Symmetric encryption','RSA','A hash','A signature'],'والمفتاح بالعام.','The key goes by public-key.'],
[8,'<code>rand()</code> مناسب لتوليد مفاتيح التشفير.','<code>rand()</code> is fine for generating keys.','F','استخدم CSPRNG.','Use a CSPRNG.'],
[8,'كلمات المرور لازم تتخزن:','Passwords should be stored:',['Hashed with bcrypt and salt','Encrypted with AES','Encrypted with RSA','In plaintext'],'اللي ينعكس ينسرق.','What is reversible can be stolen.'],
// ---- 9
[9,'أي نوع يقرأ headers فقط؟','Which type reads only headers?',['Packet filtering','Application gateway','NGFW','Proxy'],'سريع وما يشوف المحتوى.','Fast but blind to content.'],
[9,'في قواعد الجدار:','In a firewall rule list:',[['أول تطابق يفوز','The first match wins'],['آخر تطابق يفوز','The last match wins'],['كلها تنطبق','All apply'],['عشوائي','It is random']],'فالترتيب مهم.','So order matters.'],
[9,'آخر قاعدة لازم تكون:','The last rule should be:',['DENY ALL','PERMIT ALL','PERMIT 443','LOG ONLY'],'Default-deny.','Default-deny.'],
[9,'وش عنده state table؟','Which keeps a state table?',['Stateful inspection','Packet filtering','Circuit-level gateway','Honeypot'],'يعرف الرد من غيره.','It recognises replies.'],
[9,'يسمح GET ويمنع PUT في FTP:','Allows GET but blocks PUT in FTP:',['Application-level gateway','Circuit-level gateway','Packet filter','Screening router'],'يفهم أوامر التطبيق.','It understands commands.'],
[9,'SOCKS v5 مثال على:','SOCKS v5 is an example of:',['Circuit-level gateway','Packet filter','IDS','UTM'],'RFC 1928.','RFC 1928.'],
[9,'وش يضيف NGFW؟','What does an NGFW add?',['Deep packet inspection and built-in IPS','Only a faster CPU','Physical locks','Backup power'],'مع TLS inspection ومعرفة المستخدم.','Plus TLS inspection and user awareness.'],
[9,'IP spoofing ينجح مع packet filter لأنه:','IP spoofing works on a packet filter because it:',[['بدون ذاكرة ويصدق الـ header','Has no memory and trusts the header'],['بطيء','Is slow'],['مشفر','Is encrypted'],['غالي','Is expensive']],'يحكم على كل حزمة لوحدها.','It judges each packet alone.'],
[9,'سيرفر الموقع العام مكانه:','A public web server belongs in the:',['DMZ','Internal network','Restricted zone','Payroll VLAN'],'شبه موثوق.','Semi-trusted.'],
[9,'سيرفر DMZ يقدر يبدأ اتصال للداخل.','A DMZ server may initiate connections inward.','F','هذي القاعدة الحرجة.','That is the critical rule.'],
[9,'DMZ بين جدارين:','A DMZ between two firewalls is:',['Double bastion inline','Single bastion T','Screening router','Host-resident'],'أقوى من T واحد.','Stronger than single T.'],
[9,'وين يجلس **IDS**؟','Where does an **IDS** sit?',[['على نسخة من الترافيك','On a copy of the traffic'],['في الخط','Inline'],['داخل البريد','Inside email'],['عند المستخدم فقط','Only on clients']],'و IPS في الخط.','An IPS is inline.'],
[9,'خطر **false positive** في IPS؟','The danger of an IPS **false positive**?',[['يمنع ناس نظاميين','It blocks legitimate traffic'],['ما يسوي شيء','Nothing'],['يحذف السجلات','It deletes logs'],['يفتح المنافذ','It opens ports']],'لأنه يمنع تلقائيا.','It acts automatically.'],
[9,'أي طريقة تعطي تنبيهات كاذبة أكثر؟','Which method gives more false alarms?',['Anomaly detection','Signature detection','Pattern matching','Packet filtering'],'الغريب مو دائما خبيث.','Unusual is not always malicious.'],
[9,'Snort بخيار **replace**:','Snort\'s **replace** option:',[['يعدل المحتوى ويمرر الحزمة','Rewrites the payload and forwards it'],['يرمي الحزمة','Drops the packet'],['ينبه فقط','Only alerts'],['يطفي الشبكة','Shuts the network down']],'مفيد في honeypot.','Useful in a honeypot.'],
[9,'أكبر عيب في UTM؟','The main drawback of UTM?',['Concentration risk','High cost','Too many vendors','No VPN'],'جهاز واحد يطيح = الكل.','One box fails, everything fails.'],
[9,'تقسيم الشبكة يمنع إصابة أول جهاز.','Segmentation prevents the first infection.','F','يقلل blast radius فقط.','It only limits the blast radius.'],
// ---- 10
[10,'الفرق الأساسي بين virus و worm؟','The key difference between a virus and a worm?',[['الفيروس يحتاج host','A virus needs a host'],['الدودة أبطأ','A worm is slower'],['الفيروس بالشبكة فقط','A virus is network-only'],['ما فيه فرق','None']],'الدودة مستقلة.','A worm is self-contained.'],
[10,'أي وحدة **independent**؟','Which is **independent**?',['Worm','Virus','Logic bomb','Backdoor'],'الـ worm برنامج مستقل ينتشر لحاله. الـ virus والـ logic bomb والـ backdoor تعيش داخل برنامج ثاني (parasitic).','A worm is a self-contained program that spreads by itself. A virus, logic bomb and backdoor live inside another program (parasitic).'],
[10,'أدوات جاهزة تخلي غير الخبير يهاجم:','Ready-made tools for non-experts:',['Attack kits','APTs','Rootkits','Honeypots'],'Crimeware.','Crimeware.'],
[10,'ثلاث مكونات الفيروس؟','The three components of a virus?',['Infection mechanism, trigger, payload','Dormant, trigger, spread','Policy, awareness, removal','Host, network, user'],'كيف، متى، وش.','How, when, what.'],
[10,'كل فيروس لازم يمر بمرحلة dormant.','Every virus has a dormant phase.','F','مو كلها.','Not every one.'],
[10,'فيروس يعرض أحجام ملفات نظيفة:','A virus that shows clean file sizes:',['Stealth','Polymorphic','Macro','Boot sector'],'يعترض نداءات النظام.','It intercepts OS calls.'],
[10,'فيروس في ملف Excel:','A virus in an Excel file:',['Macro virus','Boot sector virus','Worm','Rootkit'],'يحتاج تفعيل macros.','Needs macros enabled.'],
[10,'أي دودة دمرت أجهزة فعلية؟','Which worm damaged physical equipment?',['Stuxnet','Melissa','Morris','SQL Slammer'],'أجهزة طرد مركزي 2010.','Centrifuges, 2010.'],
[10,'Trojan يحتاج ثغرة تقنية عشان ينجح.','A Trojan needs a technical vulnerability.','F','ثغرته ثقة الإنسان.','It exploits human trust.'],
[10,'انصاب جهازك من مجرد زيارة موقع:','Infected just by visiting a page:',['Drive-by download','Clickjacking','Pretexting','Spam'],'بدون ضغط تحميل.','No download click.'],
[10,'كود يشتغل لو انحذف اسم موظف من الرواتب:','Code that fires when a name leaves payroll:',['Logic bomb','Backdoor','Keylogger','Worm'],'مؤجل لحدث.','Triggered by an event.'],
[10,'Keylogger نوع ضيق من:','A keylogger is a narrow form of:',['Spyware','Ransomware','Worm','Rootkit'],'Spyware أوسع.','Spyware is broader.'],
[10,'الترتيب الصحيح لما تفشل الوقاية؟','The right order when prevention fails?',['Detection, identification, removal','Removal, detection, identification','Identification, removal, detection','Policy, awareness, removal'],'ما تشيل شيء ما عرفته.','You cannot remove the unidentified.'],
[10,'وش يجبر polymorphic يكشف نفسه؟','What forces polymorphic malware to reveal itself?',['CPU emulator','Fixed signature','Firewall','UPS'],'Generic decryption.','Generic decryption.'],
[10,'يكشف جهاز داخلي **مصاب من قبل**:','Reveals an **already infected** internal host:',['Egress monitor','Ingress monitor','Boot loader','Trademark'],'يراقب الطالع.','It watches outbound traffic.'],
[10,'أول تصرف مع ransomware؟','The first action with ransomware?',[['اعزل الشبكة','Isolate the network'],['طفّ الأجهزة','Power off'],['ادفع','Pay'],['حلل على الشبكة','Analyse live']],'لا تطفي، الذاكرة دليل.','Keep power on: memory is evidence.'],
// ---- 11
[11,'كمبيوتر استخدم للاحتيال. دوره:','A computer used to commit fraud is a:',['Tool','Target','Storage','Witness'],'أداة الجريمة.','The instrument.'],
[11,'أي هجوم دور الكمبيوتر فيه **target**؟','In which case is the computer a **target**?',['DDoS on a web site','Storing stolen cards','Running a scam shop','Sending fake invoices'],'الهجوم على النظام نفسه.','The system itself is attacked.'],
[11,'أسوأ غلطة بعد الحادث؟','The worst mistake after an incident?',[['مسح النظام قبل حفظ الأدلة','Wiping before evidence is preserved'],['الاتصال بالجهات','Calling law enforcement'],['حفظ السجلات','Keeping logs'],['إبلاغ الإدارة','Telling management']],'الأدلة تضيع.','Evidence is lost.'],
[11,'Copyright يستمر:','Copyright lasts:',[['عمر المؤلف + 70 سنة','Life + 70 years'],['20 سنة','20 years'],['للأبد','Forever'],['10 سنين','10 years']],'20 = patent.','20 is a patent.'],
[11,'أي وحدة تتجدد **للأبد**؟','Which can be renewed **forever**?',['Trademark','Patent','Copyright','DMCA'],'العلامة التجارية.','A trademark.'],
[11,'كتبت بنفسك خوارزمية مسجلة patent. هل يعتبر انتهاك؟','You write a patented algorithm from scratch. Infringement?',[['نعم، للـ patent','Yes, of the patent'],['لا، كودي','No, it is my code'],['نعم، للـ trademark','Yes, of the trademark'],['نعم، للـ copyright فقط','Yes, of copyright only']],'يحمي الفكرة نفسها.','It protects what it does.'],
[11,'أي وحدة استثناء في DMCA؟','Which is a DMCA exemption?',['Security testing','Selling cracks','Sharing movies','Removing DRM for fun'],'مع encryption research و reverse engineering.','With encryption research and reverse engineering.'],
[11,'مين **يعالج الدفع** في DRM؟','What **processes payments** in DRM?',['Clearinghouse','License server','Content server','Distribution platform'],'License server يعطي القواعد.','The license server issues rules.'],
[11,'«تستخدم البيانات لنفس الغرض المعلن» مبدأ:','"Use data only as announced" is:',['Consistency','Notice','Access','Enforcement'],'Notice = الإعلام نفسه.','Notice is telling them.'],
[11,'قانون الخصوصية الأمريكي للتعليم؟','The US privacy law for education?',['FERPA','HIPAA','COPPA','DMCA'],'HIPAA صحة، COPPA أطفال.','HIPAA health, COPPA children.'],
[11,'أمريكا عندها قانون خصوصية واحد شامل.','The US has one comprehensive privacy law.','F','قطاع قطاع، والأوروبي شامل.','It is sector by sector; the EU is comprehensive.'],
[11,'لو تعارض طلب المدير مع مدونة المهنة:','If an employer\'s request conflicts with the code:',[['المدونة تتقدم','The code takes precedence'],['المدير يتقدم','The employer wins'],['تستقيل فورا','Quit at once'],['تسكت','Stay silent']],'وترفع الموضوع مع بديل.','Raise it and offer alternatives.'],
[11,'أي مدونة فيها **10** التزامات؟','Which code has **ten** commitments?',['IEEE','ACM','AITP','ISO'],'ACM أربع أقسام، AITP أربع واجبات.','ACM four sections, AITP four obligations.'],
[11,'حسب The Rules، زيادة المشاركين تقلل مسؤولية كل واحد.','Under The Rules, more people means less responsibility each.','F','ليست zero-sum.','It is not zero-sum.'],
[11,'المصمم مسؤول عن الآثار:','Designers are responsible for effects that are:',['Foreseeable','Impossible to know','Illegal only','Profitable'],'المتوقعة.','Foreseeable ones.'],
];
const QO=o=>Array.isArray(o)?t(...o):o;
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const TFO=[['صح','True'],['خطأ','False']];
const lecChips=(on,k)=>seg([['كل الشباتر','All chapters'],...LEC.filter(Boolean).map(l=>[l.n+'. '+l.ar,l.n+'. '+l.en])],on,k);
// keeps a running quiz alive across a language switch
let QS=null;
function QUIZ(main,lecN){
  const box=document.createElement('div');box.className='qz';main.replaceChildren(box);
  if(!QS||QS.from!==lecN)QS={from:lecN,st:'set',l:lecN==='p'?0:lecN,c:0,m:0,p:lecN==='p'?1:0};
  const pool=()=>(QS.p?PBANK:[...PBANK,...BANK]).filter(q=>!QS.l||q[0]===QS.l);
  const start=list=>{QS.q=list.map(q=>{const tf=typeof q[3]==='string',o=tf?[0,1]:shuf(q[3].map((_,i)=>i)).sort((a,b)=>ALLOF.test(q[3][a])-ALLOF.test(q[3][b]));return {q,tf,o,ok:tf?(q[3]==='T'?0:1):0,a:null}});QS.i=0;QS.st='run';draw()};
  const text=(x,i)=>QO(x.tf?TFO[i]:x.q[3][i]);
  const draw=()=>{
    if(QS.st==='set'){const n=pool().length;
      put(box,`<h1>${t('أسئلة وتدريب','Practice questions')}</h1><p>${t(`${BANK.length+PBANK.length} سؤال على الشباتر الـ11، منها ${PBANK.length} جت في السنوات السابقة، وكل سؤال معه شرح الجواب.`,`${BANK.length+PBANK.length} questions on the eleven chapters, ${PBANK.length} of them from previous years, each with an explanation.`)}</p><h3>${t('نوع الأسئلة','Which questions')}</h3>${seg([['كل الأسئلة','All questions'],['السنوات السابقة بس','Previous years only']],QS.p,'p')}<h3>${t('الشابتر','Chapter')}</h3>${lecChips(QS.l,'l')}<h3>${t('عدد الأسئلة','Number of questions')}</h3>${seg([...(n>10?['10']:[]),...(n>20?['20']:[]),[`كلها (${n})`,`All (${n})`]],Math.min(QS.c,(n>10)+(n>20)),'c')}<h3>${t('الطريقة','Mode')}</h3>${seg([['تدريب: الجواب بعد كل سؤال','Practice: answer after each question'],['اختبار: النتيجة في النهاية','Exam: score at the end']],QS.m,'m')}<div class="btns"><button type="button" class="btn p" data-act="go">${t('ابدأ','Start')}</button></div>`)}
    else if(QS.st==='run'){const x=QS.q[QS.i],an=x.a!==null,sh=an&&!QS.m,n=QS.q.length;
      box.dataset.ch=x.q[0];put(box,`<div class="stp"><span>${t('سؤال','Question')} ${QS.i+1} ${t('من','of')} ${n}</span><span>${t('الشابتر','Chapter')} ${x.q[0]}</span></div><span class="bar"><i style="width:${(QS.i+(an?1:0))/n*100}%"></i></span>${x.q[6]?`<div class="bd"><span class="bs">${ic('clock')}${t('جا في: ','Came in: ')}${x.q[6].map(c=>t(...SRC[c])).join(t('، ',', '))}</span></div>`:''}<p class="qq">${md(t(x.q[1],x.q[2]))}</p>`+
        x.o.map(i=>`<button type="button" class="opt ${sh?(i===x.ok?'ok':i===x.a?'no':''):i===x.a?'sel':''}" data-o="${i}" ${sh?'disabled':''}>${sh&&i===x.ok?'✓ ':sh&&i===x.a?'✗ ':''}<span dir="${dirOf(text(x,i))}">${md(text(x,i))}</span></button>`).join('')+
        (sh?`<div class="out" aria-live="polite"><strong>${x.a===x.ok?t('صحيح.','Correct.'):t('مو صحيح.','Not quite.')}</strong> ${md(t(x.q[4],x.q[5]))}</div>`:'')+
        `<div class="stp"><button type="button" class="btn" data-act="quit">${t('إنهاء','End')}</button><button type="button" class="btn p" data-act="next" ${an?'':'disabled'}>${QS.i<n-1?t('التالي','Next'):t('النتيجة','See score')}</button></div>`)}
    else {const Q=QS.q.filter(x=>x.a!==null),ok=Q.filter(x=>x.a===x.ok).length,bad=Q.filter(x=>x.a!==x.ok);const ls=[...new Set(Q.map(x=>x.q[0]))].sort((a,b)=>a-b);
      put(box,`<h1>${t('نتيجتك','Your score')}</h1>${Q.length?`<p class="big"><bdi>${ok} / ${Q.length}</bdi></p>${cmp([['الشابتر','Chapter'],['الصحيح','Correct'],['المراجعة','Review']],ls.map(n=>{const a=Q.filter(x=>x.q[0]===n);return [`${n}. ${t(LEC[n].ar,LEC[n].en)}`,`<bdi>${a.filter(x=>x.a===x.ok).length} / ${a.length}</bdi>`,`<a href="#lec-${n}">${t('افتح الشرح','Open the lesson')}</a>`]}))}`:`<p>${t('ما جاوبت على أي سؤال.','You did not answer any question.')}</p>`}`+
        `<div class="btns"><button type="button" class="btn p" data-act="new">${t('اختبار جديد','New quiz')}</button>${bad.length?`<button type="button" class="btn" data-act="retry">${t(`أعد الأخطاء (${bad.length})`,`Retry mistakes (${bad.length})`)}</button>`:''}</div>`+
        (bad.length?`<h2>${t('راجع أخطاءك','Review your mistakes')}</h2>`+bad.map(x=>`<div class="note exam" data-ch="${x.q[0]}">${ic('pencil')}<div><b>${md(t(x.q[1],x.q[2]))}</b><p>${t('جوابك:','Your answer:')} <bdi dir="${dirOf(text(x,x.a))}">${md(text(x,x.a))}</bdi></p><p>${t('الصحيح:','Correct:')} <strong><bdi dir="${dirOf(text(x,x.ok))}">${md(text(x,x.ok))}</bdi></strong></p><p>${md(t(x.q[4],x.q[5]))}</p></div></div>`).join(''):''))}
  };
  box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.l){QS.l=+d.l;draw()}else if(d.p){QS.p=+d.p;draw()}else if(d.c){QS.c=+d.c;draw()}else if(d.m){QS.m=+d.m;draw()}
    else if(d.o){QS.q[QS.i].a=+d.o;draw();box.querySelector('[data-act=next]').focus({preventScroll:false})}
    else if(d.act==='go'){const p=shuf(pool()),n=p.length,m=Math.min(QS.c,(n>10)+(n>20)),k=[...(n>10?[10]:[]),...(n>20?[20]:[]),n][m];start(p.slice(0,k))}
    else if(d.act==='next'){if(QS.i<QS.q.length-1){QS.i++}else QS.st='end';draw();scrollTo(0,0)}
    else if(d.act==='quit'){QS.st='end';draw();scrollTo(0,0)}
    else if(d.act==='new'){QS.st='set';draw();scrollTo(0,0)}
    else if(d.act==='retry'){start(QS.q.filter(x=>x.a!==null&&x.a!==x.ok).map(x=>x.q))}});
  draw();
}
