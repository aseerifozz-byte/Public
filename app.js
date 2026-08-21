// ============================================================
// إعدادات الاتصال بقاعدة البيانات (Supabase)
// ============================================================
export const SUPABASE_URL = "https://gobxfvjdzcbretrltvjl.supabase.co";
export const SUPABASE_KEY = "sb_publishable_0Za2_Xo8PepjyUnBgqMrTA_-i9u26_D";

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// ============================================================
// أدوات مساعدة عامة
// ============================================================

export function starIconsHTML(stars, size = "normal") {
  let html = `<span class="stars${size === "sm" ? " sm" : ""}">`;
  for (let i = 1; i <= 5; i++) {
    html += i <= stars ? "★" : "☆";
  }
  html += "</span>";
  return html;
}

export function levelFromAverage(avg) {
  if (avg >= 4.5) return { label: "متميز", cls: "lvl-excellent" };
  if (avg >= 3.5) return { label: "جيد جدًا", cls: "lvl-vgood" };
  if (avg >= 2.5) return { label: "جيد", cls: "lvl-good" };
  return { label: "يحتاج إلى تحسين", cls: "lvl-improve" };
}

// أقرب يوم خميس (بتاريخ اليوم أو الأسبوع الحالي) بصيغة YYYY-MM-DD
export function currentThursday(refDate = new Date()) {
  const d = new Date(refDate);
  const day = d.getDay(); // 0=أحد ... 4=خميس ... 6=سبت
  const diff = 4 - day; // فرق الأيام لأقرب خميس (قد يكون سالب)
  let target;
  if (diff >= 0) {
    target = new Date(d);
    target.setDate(d.getDate() + diff);
  } else {
    target = new Date(d);
    target.setDate(d.getDate() + diff); // خميس هذا الأسبوع (ماضي)
  }
  return toDateStr(target);
}

export function toDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

const arWeekdays = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const arMonths = [
  "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
  "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر",
];

export function formatArabicDate(dateStr) {
  const d = new Date(dateStr + "T00:00:00");
  return `${arWeekdays[d.getDay()]} ${d.getDate()} ${arMonths[d.getMonth()]} ${d.getFullYear()}`;
}

// ============================================================
// جلب البيانات
// ============================================================

export async function fetchClasses() {
  const { data, error } = await supabase
    .from("classes")
    .select("*")
    .eq("active", true)
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return data;
}

export async function fetchAllClasses() {
  const { data, error } = await supabase
    .from("classes")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return data;
}

export async function fetchCriteria() {
  const { data, error } = await supabase
    .from("criteria")
    .select("*")
    .eq("active", true)
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return data;
}

export async function fetchAllCriteria() {
  const { data, error } = await supabase
    .from("criteria")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw error;
  return data;
}

export async function fetchWeeks() {
  const { data, error } = await supabase
    .from("evaluations")
    .select("week_date")
    .order("week_date", { ascending: false });
  if (error) throw error;
  const uniq = [...new Set(data.map((r) => r.week_date))];
  return uniq;
}

export async function fetchEvaluationsForWeek(weekDate) {
  const { data, error } = await supabase
    .from("evaluations")
    .select("*")
    .eq("week_date", weekDate);
  if (error) throw error;
  return data;
}

export async function fetchEvaluationsForClass(classId) {
  const { data, error } = await supabase
    .from("evaluations")
    .select("*")
    .eq("class_id", classId)
    .order("week_date", { ascending: true });
  if (error) throw error;
  return data;
}

// ============================================================
// عمليات الكتابة (تتطلب تسجيل دخول الأدمن بحكم صلاحيات RLS)
// ============================================================

export async function addClass(name, grade, sortOrder) {
  const { error } = await supabase.from("classes").insert({ name, grade, sort_order: sortOrder });
  if (error) throw error;
}

export async function updateClass(id, fields) {
  const { error } = await supabase.from("classes").update(fields).eq("id", id);
  if (error) throw error;
}

export async function deleteClass(id) {
  const { error } = await supabase.from("classes").delete().eq("id", id);
  if (error) throw error;
}

export async function addCriteria(name, sortOrder) {
  const { error } = await supabase.from("criteria").insert({ name, sort_order: sortOrder });
  if (error) throw error;
}

export async function updateCriteria(id, fields) {
  const { error } = await supabase.from("criteria").update(fields).eq("id", id);
  if (error) throw error;
}

export async function deleteCriteria(id) {
  const { error } = await supabase.from("criteria").delete().eq("id", id);
  if (error) throw error;
}

// حفظ تقييم مؤشر واحد لفصل معيّن في أسبوع معيّن (إضافة أو تعديل تلقائيًا)
export async function upsertEvaluation(classId, criteriaId, weekDate, stars) {
  const { error } = await supabase
    .from("evaluations")
    .upsert(
      {
        class_id: classId,
        criteria_id: criteriaId,
        week_date: weekDate,
        stars,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "class_id,criteria_id,week_date" }
    );
  if (error) throw error;
}

export async function deleteEvaluation(id) {
  const { error } = await supabase.from("evaluations").delete().eq("id", id);
  if (error) throw error;
}

// ============================================================
// حساب نتائج الفصول لأسبوع معيّن
// ============================================================
export function computeStandings(classes, criteria, evaluations) {
  const maxPerClass = criteria.length * 5;
  const rows = classes.map((cls) => {
    const evs = evaluations.filter((e) => e.class_id === cls.id);
    const byCriteria = {};
    let total = 0;
    criteria.forEach((c) => {
      const ev = evs.find((e) => e.criteria_id === c.id);
      const stars = ev ? ev.stars : 0;
      byCriteria[c.id] = stars;
      total += stars;
    });
    const answered = evs.length;
    const avg = answered > 0 ? total / answered : 0;
    const level = levelFromAverage(avg);
    return {
      class: cls,
      byCriteria,
      total,
      maxPerClass,
      percentage: maxPerClass ? Math.round((total / maxPerClass) * 100) : 0,
      average: avg,
      answered,
      level,
    };
  });
  rows.sort((a, b) => b.total - a.total);
  rows.forEach((r, i) => (r.rank = i + 1));
  return rows;
}
