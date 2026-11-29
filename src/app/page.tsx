import Link from "next/link";
import { hasKey } from "@/lib/ai";
import { listPages } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Home: the three steps, in order, each with its progress. */
export default async function Home() {
  const pages = await listPages();
  const ready = pages.filter((p) => p.status === "ready");
  const done = pages.filter((p) => p.status === "done");
  const next = ready[0] ?? pages.find((p) => p.status !== "done");
  return (
    <main className="home">
      <h1>पोथी</h1>
      <p className="lead">हाथ से लिखी कॉपी, अपनी आवाज़ से जाँची हुई किताब तक।</p>
      <div className="steps">
        <Link href="/add" className="step">
          <span className="ic">📷</span>
          <b>1. पन्ने जोड़ें</b>
          <span className="muted">{pages.length} पन्ने</span>
        </Link>
        <Link href={next ? `/pages/${next.id}` : "/pages"} className="step main">
          <span className="ic">🎙</span>
          <b>2. बोलकर जाँचें</b>
          <span className="muted">{ready.length} बाकी · {done.length} पूरे</span>
        </Link>
        <Link href="/book" className="step">
          <span className="ic">📖</span>
          <b>3. किताब</b>
          <span className="muted">{done.length} पन्ने तैयार</span>
        </Link>
      </div>
      <p className="foot">
        <Link href="/pages">सभी पन्ने</Link>
        {!hasKey() && <span className="chip warn">AI key not set — नई फोटो पढ़ना बंद है; जाँच और किताब चलती हैं</span>}
      </p>
    </main>
  );
}
