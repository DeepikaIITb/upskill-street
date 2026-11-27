"use client";

import { useVoiceLang } from "./voice";

/**
 * Screen text in the learner's language (the same setting as Fizz's voice).
 *   const t = useT();  t("Lock it in ✓", "पक्का करें ✓")
 * Strings sit side by side where they're used, so nothing gets out of sync with a separate file.
 */
export function useT() {
  const [lang] = useVoiceLang();
  const hi = lang === "hi";
  const t = (en: string, hindi: string) => (hi ? hindi : en);
  return Object.assign(t, { hi, lang: (lang ?? "en") as "en" | "hi" });
}
