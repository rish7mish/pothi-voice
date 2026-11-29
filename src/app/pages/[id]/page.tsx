import Link from "next/link";
import { notFound } from "next/navigation";
import Review from "@/components/Review";
import Retry from "@/components/Retry";
import { hasKey } from "@/lib/ai";
import { listPages } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function PageView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pages = await listPages();
  const i = pages.findIndex((p) => p.id === id);
  if (i < 0) notFound();
  const page = pages[i];
  if (page.status === "waiting" || page.status === "error") {
    return (
      <main className="list">
        <header className="bar">
          <Link href="/pages">← पन्ने</Link>
          <h1>पन्ना अभी पढ़ा नहीं गया</h1>
          <span />
        </header>
        {page.image && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className="wait" src={page.image} alt="कॉपी के पन्ने की फोटो" />
        )}
        <Retry id={page.id} error={page.error} />
      </main>
    );
  }
  return <Review key={page.id} page={page} prevId={pages[i - 1]?.id ?? null} nextId={pages[i + 1]?.id ?? null} aiKey={hasKey()} />;
}
