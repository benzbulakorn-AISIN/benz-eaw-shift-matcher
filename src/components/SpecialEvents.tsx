// 🎉 จัดการวันพิเศษ (v2 · แยกหมวด) — ใช้ในหน้า ⚙️ ตั้งค่า
// หมวด: 💍 ครบรอบ/วันเกิด · ✈️ เที่ยวด้วยกัน · 📌 ธุระร่วมกัน · 🎉 อื่น ๆ
// แถบหมวดด้านบนใช้กรอง · หน้าแก้ไขมีปุ่มบันทึก 1 ปุ่ม (ลบเป็นลิงก์เล็กด้านล่าง)
import { useEffect, useState, type ReactNode } from "react";
import { sb } from "../lib/supabase";
import {
  loadEvents, nextOccurrence, daysText, CATEGORIES, CATEGORY_ORDER,
  type SpecialEvent, type Category,
} from "../lib/special";
import { shortDate, todayBkk } from "../lib/dateBkk";
import { useApp, PrimaryButton, Spinner } from "./ui";

const ICONS: { icon: string; label: string }[] = [
  { icon: "🎂", label: "วันเกิด" }, { icon: "💍", label: "ครบรอบ" }, { icon: "🥂", label: "ปาร์ตี้" }, { icon: "💕", label: "เดท" },
  { icon: "✈️", label: "เที่ยว" }, { icon: "🏖️", label: "ทะเล" }, { icon: "🚗", label: "รถ/ขับรถเที่ยว" }, { icon: "🏕️", label: "แคมป์" },
  { icon: "📌", label: "นัดหมาย" }, { icon: "🏥", label: "หาหมอ" }, { icon: "🙏", label: "ทำบุญ" }, { icon: "👨‍👩‍👧", label: "ครอบครัว" },
  { icon: "🍽️", label: "ทานข้าว" }, { icon: "🎁", label: "ของขวัญ" }, { icon: "🎓", label: "รับปริญญา" }, { icon: "🎉", label: "อื่น ๆ" },
];
const REMIND = [0, 1, 3, 7, 14, 30, 60];

// ค่าเริ่มต้นตามหมวด (ใช้ตอนเพิ่มใหม่)
const DEFAULTS: Record<Category, { icon: string; yearly: boolean; remind: number }> = {
  anniversary: { icon: "💍", yearly: true, remind: 30 },
  trip:        { icon: "✈️", yearly: false, remind: 14 },
  errand:      { icon: "📌", yearly: false, remind: 3 },
  other:       { icon: "🎉", yearly: false, remind: 7 },
};

type Draft = Omit<SpecialEvent, "id"> & { id?: string };
const blank = (c: Category): Draft => ({
  title: "", icon: DEFAULTS[c].icon, event_date: todayBkk(), category: c,
  yearly: DEFAULTS[c].yearly, show_years: true, remind_days: DEFAULTS[c].remind, note: "",
});

export default function SpecialEvents() {
  const { version, bump } = useApp();
  const [list, setList] = useState<SpecialEvent[] | null>(null);
  const [edit, setEdit] = useState<Draft | null>(null);
  const [filter, setFilter] = useState<Category | "all">("all");
  const today = todayBkk();

  useEffect(() => { loadEvents(true).then(setList).catch(() => setList([])); }, [version]);

  if (edit) return <EventForm draft={edit} onDone={changed => { setEdit(null); if (changed) bump(); }} />;
  if (!list) return <Spinner />;

  const rows = list.map(ev => ({ ev, next: nextOccurrence(ev, today) }));
  const active = rows.filter(r => r.next).sort((a, b) => a.next!.days - b.next!.days);
  const past = rows.filter(r => !r.next);
  const count = (c: Category) => active.filter(r => r.ev.category === c).length;
  const groups = CATEGORY_ORDER.filter(c => filter === "all" || filter === c)
    .map(c => ({ c, items: active.filter(r => r.ev.category === c) }))
    .filter(g => g.items.length);

  return (
    <div className="flex flex-col gap-3">
      {/* แถบหมวด */}
      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        <Chip on={filter === "all"} onClick={() => setFilter("all")} color="#64748B">ทั้งหมด {active.length}</Chip>
        {CATEGORY_ORDER.map(c => count(c) > 0 && (
          <Chip key={c} on={filter === c} onClick={() => setFilter(c)} color={CATEGORIES[c].color}>
            {CATEGORIES[c].icon} {CATEGORIES[c].label} {count(c)}
          </Chip>
        ))}
      </div>

      {active.length === 0 && <p className="rounded-xl bg-slate-700/50 px-3 py-4 text-center text-sm text-slate-400">🎈 ยังไม่มีวันพิเศษ</p>}

      {groups.map(({ c, items }) => (
        <div key={c}>
          <p className="mb-1.5 flex items-center gap-1.5 px-1 text-sm font-extrabold" style={{ color: CATEGORIES[c].color }}>
            {CATEGORIES[c].icon} {CATEGORIES[c].label}
          </p>
          <div className="flex flex-col gap-1.5">
            {items.map(({ ev, next }) => (
              <button key={ev.id} type="button" onClick={() => setEdit({ ...ev, note: ev.note ?? "" })}
                className="flex min-h-14 items-center gap-3 rounded-xl bg-slate-700/50 px-3 py-2 text-left"
                style={{ boxShadow: `inset 3px 0 0 ${CATEGORIES[c].color}` }}>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl" style={{ background: CATEGORIES[c].color + "26" }} aria-hidden>{ev.icon}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{ev.title}{next!.years ? ` · ครบ ${next!.years} ปี` : ""}</span>
                  <span className="block truncate text-xs text-slate-400">
                    {shortDate(next!.date)} · {ev.yearly ? "ทุกปี" : "ครั้งเดียว"} · {ev.remind_days ? `🔔 ${ev.remind_days} วัน` : "🔕"}
                  </span>
                </span>
                <span className={`shrink-0 text-sm font-bold ${next!.days <= ev.remind_days ? "text-pink-300" : "text-slate-400"}`}>{daysText(next!.days)}</span>
              </button>
            ))}
          </div>
        </div>
      ))}

      {past.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer text-slate-400">ผ่านไปแล้ว ({past.length})</summary>
          <div className="mt-1.5 flex flex-col gap-1">
            {past.map(({ ev }) => (
              <button key={ev.id} type="button" onClick={() => setEdit({ ...ev, note: ev.note ?? "" })}
                className="flex items-center gap-2 rounded-lg bg-slate-700/30 px-3 py-2 text-left opacity-70">
                {ev.icon} {ev.title} · {shortDate(ev.event_date)}
              </button>
            ))}
          </div>
        </details>
      )}

      <button type="button" onClick={() => setEdit(blank(filter === "all" ? "anniversary" : filter))}
        className="flex min-h-12 items-center justify-center rounded-xl border-2 border-dashed border-slate-600 font-bold text-slate-200">
        ➕ เพิ่มวันพิเศษ
      </button>
      <p className="rounded-xl bg-slate-700/40 px-3 py-2 text-xs text-slate-400">
        💬 เพิ่มจากกลุ่ม LINE ได้: <b className="text-slate-200">เที่ยว 26/12 สระบุรี</b> · <b className="text-slate-200">ธุระ 5/1 ต่อประกันรถ</b> · <b className="text-slate-200">วันเกิด 29/1/2540 Eaw</b>
      </p>
    </div>
  );
}

function Chip({ on, onClick, color, children }: { on: boolean; onClick: () => void; color: string; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className="min-h-9 shrink-0 whitespace-nowrap rounded-full px-3 text-sm font-bold"
      style={on ? { background: color, color: "#fff" } : { background: color + "1f", color }}>
      {children}
    </button>
  );
}

function EventForm({ draft, onDone }: { draft: Draft; onDone: (changed: boolean) => void }) {
  const { me, toast } = useApp();
  const [d, setD] = useState<Draft>(draft);
  const [custom, setCustom] = useState(!REMIND.includes(draft.remind_days));
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD(p => ({ ...p, [k]: v }));

  // เปลี่ยนหมวด: ถ้าเป็นรายการใหม่ ปรับค่าเริ่มต้นให้ด้วย
  function pickCategory(c: Category) {
    setD(p => p.id ? { ...p, category: c } : {
      ...p, category: c, icon: DEFAULTS[c].icon, yearly: DEFAULTS[c].yearly, remind_days: DEFAULTS[c].remind,
    });
    if (!d.id) setCustom(false);
  }

  const title = d.title.trim();
  const valid = title.length > 0 && /^\d{4}-\d{2}-\d{2}$/.test(d.event_date)
    && Number.isInteger(d.remind_days) && d.remind_days >= 0 && d.remind_days <= 90;

  async function save() {
    if (!valid) return;
    setSaving(true);
    const row = {
      title: title.slice(0, 40), icon: d.icon, event_date: d.event_date, category: d.category, yearly: d.yearly,
      show_years: d.yearly && d.show_years, remind_days: d.remind_days, note: d.note?.trim().slice(0, 100) || null,
    };
    const { error } = d.id
      ? await sb.from("special_events").update(row).eq("id", d.id)
      : await sb.from("special_events").insert({ ...row, created_by: me.id });
    setSaving(false);
    if (error) { toast(/category/i.test(error.message) ? "🔒 รัน SQL 018 ก่อน" : "❌ บันทึกไม่สำเร็จ"); return; }
    await loadEvents(true);
    toast("บันทึกแล้ว ✅");
    onDone(true);
  }

  async function remove() {
    if (!d.id || !window.confirm(`ลบ "${d.title}" ?`)) return;
    const { error } = await sb.from("special_events").delete().eq("id", d.id);
    if (error) { toast("❌ ลบไม่สำเร็จ"); return; }
    await loadEvents(true);
    toast("🗑️ ลบแล้ว");
    onDone(true);
  }

  return (
    <div className="flex flex-col gap-4">
      <button type="button" onClick={() => onDone(false)} className="self-start font-semibold text-violet-300">‹ รายการวันพิเศษ</button>

      {/* หมวด */}
      <div>
        <p className="mb-1.5 text-sm font-semibold text-slate-400">หมวด</p>
        <div className="grid grid-cols-2 gap-2">
          {CATEGORY_ORDER.map(c => {
            const on = d.category === c, x = CATEGORIES[c];
            return (
              <button key={c} type="button" onClick={() => pickCategory(c)} aria-pressed={on}
                className={`min-h-12 rounded-xl border-2 px-2 text-sm font-bold ${on ? "" : "border-transparent bg-slate-700/60"}`}
                style={on ? { borderColor: x.color, background: x.color + "26" } : undefined}>
                {x.icon} {x.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-sm font-semibold text-slate-400">ไอคอน</p>
        <div className="grid grid-cols-8 gap-1.5">
          {ICONS.map(x => (
            <button key={x.icon} type="button" onClick={() => set("icon", x.icon)} aria-label={x.label} aria-pressed={d.icon === x.icon}
              className={`flex aspect-square items-center justify-center rounded-xl text-xl ${d.icon === x.icon ? "bg-pink-500/30 ring-2 ring-pink-400" : "bg-slate-700/60"}`}>
              {x.icon}
            </button>
          ))}
        </div>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-slate-400">ชื่อ</span>
        <input value={d.title} maxLength={40} onChange={e => set("title", e.target.value)}
          placeholder={d.category === "trip" ? "เช่น Trip สระบุรี 3 วัน 2 คืน" : d.category === "errand" ? "เช่น ต่อประกันรถ" : "เช่น วันเกิด Eaw"}
          className="min-h-12 rounded-xl bg-slate-700 px-3" />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-slate-400">{d.yearly ? "วันที่จริงครั้งแรก (เช่น วันเกิด/วันแต่งงาน)" : "วันที่"}</span>
        <input type="date" value={d.event_date} onChange={e => set("event_date", e.target.value)} className="min-h-12 rounded-xl bg-slate-700 px-3" />
      </label>

      <div className="flex flex-col gap-2 rounded-xl bg-slate-700/40 p-3">
        <Switch label="🔁 ซ้ำทุกปี" on={d.yearly} onChange={v => set("yearly", v)} />
        {d.yearly && <Switch label="🔢 แสดง “ครบ N ปี”" on={d.show_years} onChange={v => set("show_years", v)} />}
      </div>

      <div>
        <p className="mb-1.5 text-sm font-semibold text-slate-400">🔔 แจ้งใน LINE ทุกวัน 19:00 ล่วงหน้า</p>
        <div className="flex flex-wrap gap-1.5">
          {REMIND.map(n => (
            <button key={n} type="button" onClick={() => { setCustom(false); set("remind_days", n); }} aria-pressed={!custom && d.remind_days === n}
              className={`min-h-10 rounded-full px-3 text-sm font-semibold ${!custom && d.remind_days === n ? "bg-violet-600 text-white" : "bg-slate-700/60"}`}>
              {n === 0 ? "ไม่เตือน" : `${n} วัน`}
            </button>
          ))}
          <button type="button" onClick={() => setCustom(true)} aria-pressed={custom}
            className={`min-h-10 rounded-full px-3 text-sm font-semibold ${custom ? "bg-violet-600 text-white" : "bg-slate-700/60"}`}>กำหนดเอง</button>
        </div>
        {custom && (
          <label className="mt-2 flex items-center gap-2">
            <input type="number" inputMode="numeric" min={0} max={90} value={d.remind_days}
              onChange={e => set("remind_days", Math.max(0, Math.min(90, Math.trunc(Number(e.target.value) || 0))))}
              className="min-h-12 w-24 rounded-xl bg-slate-700 px-3 text-center" />
            <span className="text-sm">วันก่อนถึงวัน (สูงสุด 90)</span>
          </label>
        )}
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-sm font-semibold text-slate-400">📝 หมายเหตุ</span>
        <input value={d.note ?? ""} maxLength={100} onChange={e => set("note", e.target.value)} placeholder="เช่น จองที่พักแล้ว"
          className="min-h-12 rounded-xl bg-slate-700 px-3" />
      </label>

      <PrimaryButton disabled={!valid || saving} onClick={save}>{saving ? "⏳ กำลังบันทึก..." : "💾 บันทึก"}</PrimaryButton>
      {d.id && <button type="button" onClick={remove} className="text-sm font-semibold text-rose-400">🗑️ ลบรายการนี้</button>}
    </div>
  );
}

function Switch({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-3">
      <span className="font-semibold">{label}</span>
      <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)}
        className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${on ? "bg-emerald-500" : "bg-slate-600"}`}>
        <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? "left-7" : "left-1"}`} />
      </button>
    </div>
  );
}
