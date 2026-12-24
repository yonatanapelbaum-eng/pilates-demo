import { cache } from "react";
import * as base from "@/data/studio";
import type { ClassKey, Slot } from "@/data/studio";
import { sheet } from "@/data/sheet";
import { parseCsv } from "./csv";

// Everything the studio owner can edit in Google Sheets, merged over data/studio.ts.
//
// If the sheet can't be read or holds an invalid value (a price that isn't a
// number, an unknown class), this throws. The page is static and refreshed in the
// background, so a failed refresh leaves the last good version on the site.

const SHEETS = "https://docs.google.com/spreadsheets/d";

type Row = Record<string, string>;
type Tab = keyof typeof sheet.tabs;

export type Picture = { src: string; alt: string; position?: string; fallback: string };
export type Plan = {
  id: string;
  name: string;
  text: string;
  featured: string;
  cta: string;
  options: { label: string; price: number; period: string }[];
};
export type Whatsapp = typeof base.whatsapp;

function fail(tab: string, message: string): never {
  throw new Error(`[Google Sheets] לשונית "${tab}": ${message}`);
}

const tabNames: Record<Tab, string> = {
  details: "פרטים",
  pricing: "מחירים",
  hours: "שעות פתיחה",
  schedule: "מערכת שיעורים",
  testimonials: "המלצות",
  team: "צוות",
  images: "תמונות",
  faq: "שאלות",
};

async function readTab(tab: Tab): Promise<Row[]> {
  const res = await fetch(`${SHEETS}/${sheet.id}/export?format=csv&gid=${sheet.tabs[tab]}`, {
    next: { revalidate: 10 },
    signal: AbortSignal.timeout(10_000),
  });
  // A sheet that isn't shared answers with a sign-in page instead of CSV.
  if (!res.ok || !res.headers.get("content-type")?.includes("text/csv")) {
    fail(tabNames[tab], `אי אפשר לקרוא (${res.status}). לבדוק שהטבלה משותפת לצפייה לכל מי שיש לו את הקישור.`);
  }
  return parseCsv(await res.text());
}

const need = (tab: string, row: Row, key: string) => row[key] || fail(tab, `חסר ערך בעמודה "${key}"`);

function price(tab: string, raw: string) {
  const n = Number(raw.replace(/[₪,\s\u200e\u200f]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : fail(tab, `המחיר "${raw}" אינו מספר`);
}

const digits = (s: string) => s.replace(/\D/g, "").replace(/^0/, "972");

/** Turns a Google Drive share link into a direct image address; other https links stay as they are. */
export function imageUrl(tab: string, raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return fail(tab, `"${raw}" אינו קישור`);
  }
  if (url.protocol !== "https:") fail(tab, "קישור לתמונה חייב להתחיל ב-https");
  if (url.hostname === "drive.google.com") {
    const id = url.pathname.match(/\/d\/([\w-]+)/)?.[1] ?? url.searchParams.get("id");
    return id ? `https://lh3.googleusercontent.com/d/${id}=w1600` : fail(tab, "זה קישור לתיקייה ולא לתמונה");
  }
  return url.href;
}

function buildPlans(rows: Row[]): Plan[] {
  const tab = "מחירים";
  const plans: Plan[] = [];
  for (const r of rows) {
    const name = need(tab, r, "שם");
    let plan = plans.find((p) => p.name === name);
    if (!plan) {
      const i = plans.length;
      plan = {
        id: `plan-${i}`,
        name,
        text: r["תיאור"] ?? "",
        featured: r["תגית"] ?? "",
        cta: base.pricingSection.plans[i]?.cta ?? "לפרטים",
        options: [],
      };
      plans.push(plan);
    }
    plan.options.push({ label: r["אפשרות"] ?? "", price: price(tab, need(tab, r, "מחיר")), period: r["תקופה"] ?? "" });
  }
  return plans.length ? plans : fail(tab, "אין מחירים");
}

function buildSchedule(rows: Row[]): Slot[][] {
  const tab = "מערכת שיעורים";
  const week: Slot[][] = base.days.map(() => []);
  for (const r of rows) {
    const day = base.days.findIndex((d) => d.long === need(tab, r, "יום"));
    if (day < 0) fail(tab, `יום לא מוכר: "${r["יום"]}"`);
    const t = need(tab, r, "שעה").match(/^(\d{1,2}):(\d{2})/) ?? fail(tab, `שעה לא תקינה: "${r["שעה"]}"`);
    const type = (Object.keys(base.classTypes) as ClassKey[]).find((k) => base.classTypes[k].short === need(tab, r, "שיעור"));
    if (!type) fail(tab, `שיעור לא מוכר: "${r["שיעור"]}"`);
    week[day].push({ time: `${t[1].padStart(2, "0")}:${t[2]}`, type, teacher: need(tab, r, "מדריכה") });
  }
  week.forEach((d) => d.sort((a, b) => a.time.localeCompare(b.time)));
  return week;
}

const imageRows: Record<keyof typeof base.images, string> = {
  hero: "תמונה ראשית",
  reformer: "מכשירים",
  mat: "מזרן",
  barre: "בר",
  prenatal: "הריון ואחרי לידה",
};

function assemble(t: Record<Tab, Row[]> | null) {
  const { studio: s, hero } = base;
  const info: Row = Object.fromEntries((t?.details ?? []).map((r) => [r["מה"], r["ערך"]]));
  const get = (key: string, fallback: string) => (t ? info[key] || fail("פרטים", `חסר ערך ל"${key}"`) : fallback);

  const address = get("כתובת", s.address);
  const phone = get("טלפון", s.phoneDisplay);
  const instagram = get("אינסטגרם", s.instagram);
  if (!instagram.startsWith("https://")) fail("פרטים", "קישור האינסטגרם חייב להתחיל ב-https");

  const studio = {
    ...s,
    name: get("שם הסטודיו", s.name),
    tagline: get("שורת תיאור", s.tagline),
    address,
    mapQuery: address,
    phoneDisplay: phone,
    phoneHref: `tel:+${digits(phone)}`,
    instagram,
    hours: t ? t.hours.map((r) => ({ days: need("שעות פתיחה", r, "ימים"), time: need("שעות פתיחה", r, "שעות") })) : s.hours,
  };

  const plans: Plan[] = t
    ? buildPlans(t.pricing)
    : base.pricingSection.plans.map((p) => ({ ...p, featured: p.featured ?? "" }));
  // The first price row is always the trial class; the hero, coupon and description quote it.
  const trial = `${plans[0].options[0].price} ₪`;

  const images = Object.fromEntries(
    (Object.keys(imageRows) as (keyof typeof base.images)[]).map((key) => {
      const own: { src: string; alt: string; position?: string } = base.images[key];
      const link = t?.images.find((r) => r["איפה באתר"] === imageRows[key])?.["קישור לתמונה"];
      const src = link ? imageUrl("תמונות", link) : own.src;
      const swapped = src !== own.src;
      const alt = swapped ? (key === "hero" ? studio.name : base.classTypes[key].name) : own.alt;
      return [key, { src, alt, position: swapped ? undefined : own.position, fallback: own.src }];
    }),
  ) as Record<keyof typeof base.images, Picture>;

  const members = t
    ? t.team.map((r, i) => {
        const name = need("צוות", r, "שם");
        const fallback = base.teamSection.members[i % base.teamSection.members.length].image;
        const link = r["קישור לתמונה"];
        return { name, role: r["תפקיד"] ?? "", text: r["תיאור"] ?? "", image: link ? imageUrl("צוות", link) : fallback, alt: name, fallback };
      })
    : base.teamSection.members.map((m) => ({ ...m, fallback: m.image }));

  return {
    studio,
    whatsapp: { ...base.whatsapp, number: digits(get("וואטסאפ", base.whatsapp.number)) } as Whatsapp,
    hero: {
      ...hero,
      title: get("כותרת ראשית", hero.title),
      subtitle: get("טקסט פתיחה", hero.subtitle),
      primary: { ...hero.primary, label: `לשיעור ניסיון ב-${trial}` },
    },
    plans,
    trial,
    images,
    members,
    schedule: t ? buildSchedule(t.schedule) : base.schedule,
    testimonials: t
      ? t.testimonials.map((r) => ({ quote: need("המלצות", r, "המלצה"), name: need("המלצות", r, "שם"), city: r["עיר"] ?? "" }))
      : base.testimonialsSection.items,
    faq: t
      ? t.faq.map((r) => ({ topic: need("שאלות", r, "נושא"), q: need("שאלות", r, "שאלה"), a: need("שאלות", r, "תשובה") }))
      : base.faqSection.items,
    // A photo's credit is shown only while that photo is on the site.
    credits: base.credits.filter((c) => !c.image || images[c.image].src === images[c.image].fallback),
    seo: {
      title: `${studio.name} | ${studio.tagline} ב${s.city}`,
      description: `${get("טקסט פתיחה", hero.subtitle)} שיעור ניסיון ב-${trial}.`,
    },
  };
}

export type Content = ReturnType<typeof assemble>;

export const getContent = cache(async (): Promise<Content> => {
  if (!sheet.id) return assemble(null);
  const tabs = Object.keys(sheet.tabs) as Tab[];
  const rows = await Promise.all(tabs.map(readTab));
  return assemble(Object.fromEntries(tabs.map((k, i) => [k, rows[i]])) as Record<Tab, Row[]>);
});
