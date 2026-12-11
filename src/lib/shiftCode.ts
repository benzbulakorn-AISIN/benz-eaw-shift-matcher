// 🔤 ป้ายตัวอักษรสั้นแบบแอปตารางเวรเดิม (Day · D/A · Night · N/A · off · Vac · after)
// ใช้ในช่องปฏิทิน แทนไอคอนที่ดูยาก
import type { DayInfo, ShiftType } from "./data";
import { WORKING } from "./matching";

export type Code = { text: string; color: string };

// สีตัวอักษรใกล้เคียงแอปเดิม
export const EAW_CODE: Record<string, Code> = {
  MORNING:   { text: "Day",   color: "#C9A800" },
  AFTERNOON: { text: "after", color: "#F07F7F" },
  NIGHT:     { text: "Night", color: "#7F86D6" },
  DA:        { text: "D/A",   color: "#8DB255" },
  NA:        { text: "N/A",   color: "#9CA3AF" },
  OFF:       { text: "off",   color: "#E879B0" },
  LEAVE:     { text: "Vac",   color: "#22B8CF" },
  UNKNOWN:   { text: "?",     color: "#F97316" },
};

export function eawCode(d: DayInfo, typeMap: Map<string, ShiftType>): Code {
  if (!d.shift) return { text: "–", color: "#94A3B8" };
  return EAW_CODE[d.shift.code] ?? { text: typeMap.get(d.shift.code)?.label_en?.slice(0, 5) ?? "?", color: "#94A3B8" };
}

export function benzCode(d: DayInfo): Code {
  if (!d.dayType) return { text: "–", color: "#94A3B8" };
  if (d.qe === "leave") return { text: "ลา", color: "#EC4899" };
  if (d.qe === "partial") return { text: "ลา½", color: "#EC4899" };
  if (WORKING.includes(d.dayType)) return d.ot ? { text: "OT", color: "#7C3AED" } : { text: "งาน", color: "#3B82F6" };
  return d.ot ? { text: "OT", color: "#7C3AED" } : { text: "หยุด", color: "#22C55E" };
}
