"use client";

import { useRouter } from "next/navigation";
import { LANG_COOKIE, T, type Lang } from "@/lib/i18n";

/** The हिंदी / English switch. Remembers the choice for a year and redraws the page in place. */
export default function LangSwitch({ lang }: { lang: Lang }) {
  const router = useRouter();
  const next: Lang = lang === "hi" ? "en" : "hi";
  return (
    <button
      type="button"
      className="langswitch"
      lang={next}
      aria-label={T[lang].switchLabel}
      onClick={() => {
        document.cookie = `${LANG_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
        router.refresh();
      }}
    >
      {T[lang].switchTo}
    </button>
  );
}
