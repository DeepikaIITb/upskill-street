import { COURSE } from "./course";

/**
 * What a person can DO after the course: six plain-language skills, each earned by finishing
 * the days that teach it. Shown as the promise on the welcome screen, as "skills unlocked" on
 * My street, and as the recap on /done. Edit the wording here and all three update.
 */
export type Skill = {
  id: string;
  icon: string;
  title: { en: string; hi: string };
  line: { en: string; hi: string };
  /** the days that teach it; unlocked when all of them are done */
  days: number[];
};

const TECH_DAYS = COURSE.days.filter((d) => d.tech).map((d) => d.day);

export const SKILLS: Skill[] = [
  {
    id: "pick",
    icon: "🎯",
    title: { en: "Pick the right jobs for AI", hi: "सही काम AI को देना" },
    line: { en: "Drafts, messages, ideas: yes. Legal, health and money decisions: no.", hi: "रफ़ कॉपी, मैसेज, आइडिया: हाँ. क़ानून, सेहत और पैसे के फ़ैसले: नहीं." },
    days: [1, 11],
  },
  {
    id: "check",
    icon: "🔍",
    title: { en: "Catch AI's mistakes", hi: "AI की ग़लती पकड़ना" },
    line: { en: "Check names, numbers and dates in 30 seconds.", hi: "नाम, नंबर और तारीख़ें 30 सेकंड में चेक करना." },
    days: [2, 5],
  },
  {
    id: "ask",
    icon: "✍️",
    title: { en: "Ask AI the right way", hi: "AI से सही तरीक़े से पूछना" },
    line: { en: "Role, task, format, plus the small details. Or let AI ask you first.", hi: "रोल, काम, फ़ॉर्मैट, और छोटी छोटी बातें. या AI को पहले सवाल पूछने देना." },
    days: [3, 4, 6],
  },
  {
    id: "work",
    icon: "📨",
    title: { en: "Use AI for everyday work", hi: "रोज़ के काम में AI" },
    line: { en: "Emails, messages, short summaries and weekly plans, with saved prompts.", hi: "ईमेल, मैसेज, छोटा सार और हफ़्ते का प्लान, सेव किए हुए प्रॉम्प्ट के साथ." },
    days: [8, 9, 10],
  },
  {
    id: "safe",
    icon: "🔒",
    title: { en: "Stay safe with AI", hi: "AI के साथ सुरक्षित रहना" },
    line: { en: "Never paste PAN, Aadhaar, OTPs or passwords. Know your privacy setting.", hi: "PAN, आधार, OTP या पासवर्ड कभी पेस्ट नहीं. अपनी प्राइवेसी सेटिंग पता होना." },
    days: [12],
  },
  {
    id: "words",
    icon: "📖",
    title: { en: "Understand AI words", hi: "AI के शब्द समझना" },
    line: { en: "14 words like LLM, token and hallucination, so AI talk makes sense.", hi: "LLM, टोकन, हैलुसिनेशन जैसे 14 शब्द, ताकि AI की बातें समझ आएँ." },
    days: TECH_DAYS,
  },
];

/** how far along each skill is, from the set of finished days */
export function skillProgress(done: Record<number, unknown>) {
  return SKILLS.map((s) => {
    const got = s.days.filter((d) => done[d]).length;
    return { skill: s, got, total: s.days.length, unlocked: got === s.days.length };
  });
}
