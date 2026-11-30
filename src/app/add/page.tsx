import Link from "next/link";
import AddPage from "@/components/AddPage";
import LangSwitch from "@/components/LangSwitch";
import { hasKey } from "@/lib/ai";
import { T } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { listPages } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Add() {
  const lang = await getLang();
  const t = T[lang];
  const pages = await listPages();
  const notebooks = [...new Set(pages.filter((p) => !p.sample).map((p) => p.notebook))];
  return (
    <main className="list">
      <header className="bar">
        <Link href="/">{t.home}</Link>
        <h1>{t.addPages}</h1>
        <div className="barright">
          <Link href="/pages">{t.pages}</Link>
          <LangSwitch lang={lang} />
        </div>
      </header>
      <AddPage notebooks={notebooks} aiKey={hasKey()} lang={lang} />
    </main>
  );
}
