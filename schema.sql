-- ============================================================
-- مؤشر تميز الفصول — إعداد قاعدة البيانات (نفّذي هذا مرة واحدة فقط)
-- ============================================================

-- 1) جدول الفصول
create table if not exists classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  grade text,
  sort_order int default 0,
  active boolean not null default true,
  created_at timestamptz default now()
);

-- 2) جدول مؤشرات التقييم (قابلة للتعديل من لوحة التحكم)
create table if not exists criteria (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sort_order int default 0,
  active boolean not null default true,
  created_at timestamptz default now()
);

-- 3) جدول التقييمات الأسبوعية (تقييم واحد لكل فصل + مؤشر + أسبوع)
create table if not exists evaluations (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references classes(id) on delete cascade,
  criteria_id uuid not null references criteria(id) on delete cascade,
  week_date date not null,
  stars int not null check (stars between 1 and 5),
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (class_id, criteria_id, week_date)
);

create index if not exists idx_evaluations_week on evaluations(week_date);
create index if not exists idx_evaluations_class on evaluations(class_id);

-- ============================================================
-- تفعيل الحماية (RLS): الجميع يقرأ، فقط الأدمن المسجّل دخول يعدّل
-- ============================================================
alter table classes enable row level security;
alter table criteria enable row level security;
alter table evaluations enable row level security;

drop policy if exists "public read classes" on classes;
create policy "public read classes" on classes for select using (true);
drop policy if exists "auth write classes" on classes;
create policy "auth write classes" on classes for all
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "public read criteria" on criteria;
create policy "public read criteria" on criteria for select using (true);
drop policy if exists "auth write criteria" on criteria;
create policy "auth write criteria" on criteria for all
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

drop policy if exists "public read evaluations" on evaluations;
create policy "public read evaluations" on evaluations for select using (true);
drop policy if exists "auth write evaluations" on evaluations;
create policy "auth write evaluations" on evaluations for all
  using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- ============================================================
-- بيانات أولية: 6 مؤشرات + 15 فصل (تقدرين تعدّلينها لاحقًا من لوحة التحكم)
-- ============================================================
insert into criteria (name, sort_order)
select * from (values
  ('التأخر الصباحي', 1),
  ('الالتزام بالزي المدرسي', 2),
  ('الالتزام بالطابور الصباحي', 3),
  ('نظافة الفصل', 4),
  ('التحصيل الدراسي', 5),
  ('الأدب والهدوء والانضباط', 6)
) as v(name, sort_order)
where not exists (select 1 from criteria);

insert into classes (name, grade, sort_order)
select * from (values
  ('أول متوسط 1','أول متوسط',1),
  ('أول متوسط 2','أول متوسط',2),
  ('أول متوسط 3','أول متوسط',3),
  ('أول متوسط 4','أول متوسط',4),
  ('أول متوسط 5','أول متوسط',5),
  ('ثاني متوسط 1','ثاني متوسط',6),
  ('ثاني متوسط 2','ثاني متوسط',7),
  ('ثاني متوسط 3','ثاني متوسط',8),
  ('ثاني متوسط 4','ثاني متوسط',9),
  ('ثاني متوسط 5','ثاني متوسط',10),
  ('ثالث متوسط 1','ثالث متوسط',11),
  ('ثالث متوسط 2','ثالث متوسط',12),
  ('ثالث متوسط 3','ثالث متوسط',13),
  ('ثالث متوسط 4','ثالث متوسط',14),
  ('ثالث متوسط 5','ثالث متوسط',15)
) as v(name, grade, sort_order)
where not exists (select 1 from classes);
