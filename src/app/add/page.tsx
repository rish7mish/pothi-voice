import Link from "next/link";
import AddPage from "@/components/AddPage";
import { hasKey } from "@/lib/ai";
import { listPages } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function Add() {
  const pages = await listPages();
  const notebooks = [...new Set(pages.filter((p) => !p.sample).map((p) => p.notebook))];
  return (
    <main className="list">
      <header className="bar">
        <Link href="/">← घर</Link>
        <h1>पन्ने जोड़ें</h1>
        <Link href="/pages">पन्ने</Link>
      </header>
      <AddPage notebooks={notebooks} aiKey={hasKey()} />
    </main>
  );
}
