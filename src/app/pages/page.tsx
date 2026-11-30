import Link from "next/link";
import LangSwitch from "@/components/LangSwitch";
import { T } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { listPages } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function PagesList() {
  const lang = await getLang();
  const t = T[lang];
  const pages = await listPages();
  const books = [...new Set(pages.map((p) => p.notebook))];
  return (
    <main className="list">
      <header className="bar">
        <Link href="/">{t.home}</Link>
        <h1>{t.allPages}</h1>
        <div className="barright">
          <Link href="/add">{t.add}</Link>
          <LangSwitch lang={lang} />
        </div>
      </header>
      {books.map((b) => (
        <section key={b}>
          <h2>{b}</h2>
          <ul>
            {pages
              .filter((p) => p.notebook === b)
              .map((p, i) => (
                <li key={p.id}>
                  <Link href={`/pages/${p.id}`}>
                    <span>{t.pageN(p.pageNo ?? i + 1)}{p.title ? ` · ${p.title}` : ""}</span>
                    <span className={`chip ${p.status}`}>{t.status[p.status]}</span>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      ))}
      {!pages.length && <p className="muted">{t.noPages}</p>}
    </main>
  );
}
