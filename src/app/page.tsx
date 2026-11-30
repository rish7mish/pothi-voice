import Link from "next/link";
import LangSwitch from "@/components/LangSwitch";
import { hasKey } from "@/lib/ai";
import { T } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { listPages } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Home: the three steps, in order, each with its progress. */
export default async function Home() {
  const lang = await getLang();
  const t = T[lang];
  const pages = await listPages();
  const ready = pages.filter((p) => p.status === "ready");
  const done = pages.filter((p) => p.status === "done");
  const next = ready[0] ?? pages.find((p) => p.status !== "done");
  return (
    <main className="home">
      <LangSwitch lang={lang} />
      <h1>पोथी</h1>
      <p className="lead">{t.lead}</p>
      <p className="guide" lang="en">{t.guide}</p>
      <div className="steps">
        <Link href="/add" className="step">
          <span className="ic">📷</span>
          <b>{t.step1}</b>
          <span className="muted">{t.nPages(pages.length)}</span>
        </Link>
        <Link href={next ? `/pages/${next.id}` : "/pages"} className="step main">
          <span className="ic">🎙</span>
          <b>{t.step2}</b>
          <span className="muted">{t.leftDone(ready.length, done.length)}</span>
        </Link>
        <Link href="/book" className="step">
          <span className="ic">📖</span>
          <b>{t.step3}</b>
          <span className="muted">{t.nReady(done.length)}</span>
        </Link>
      </div>
      <p className="foot">
        <Link href="/pages">{t.allPages}</Link>
        {!hasKey() && <span className="chip warn">{t.noKeyHome}</span>}
      </p>
    </main>
  );
}
