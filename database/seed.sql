BEGIN;
INSERT INTO categories VALUES ('ai','ذكاء اصطناعي','Artificial Intelligence',1);
INSERT INTO categories VALUES ('planning','تخطيط الدروس','Lesson Planning',2);
INSERT INTO categories VALUES ('assessment','متابعة وتقويم','Tracking & Assessment',3);
INSERT INTO products VALUES ('teacher-prompts','ai','حزمة 120 برومبتًا عمليًا للمعلمين','120 Practical AI Prompts for Teachers',79,'ready','previews/product-01-cover.png','previews/product-01-preview.pdf',NULL,NULL,1);
INSERT INTO products VALUES ('lesson-5e','planning','حزمة تخطيط الدروس التفاعلية بنموذج 5E','Interactive 5E Lesson Planning Kit',99,'ready','previews/product-02-cover.png','previews/product-02-preview.pdf',NULL,NULL,2);
INSERT INTO products VALUES ('student-tracker','assessment','متابع أداء الطلاب الذكي','Smart Student Performance Tracker',89,'ready','previews/product-03-cover.png','previews/product-03-preview.pdf',NULL,NULL,3);
COMMIT;
