import type { ReactNode } from "react";
import Link from "next/link";
import type { LegalDocument } from "@/lib/legal-documents";

export function LegalDocumentPage({ document }: { document: LegalDocument }) {
  return (
    <main className="bg-slate-50 py-10 sm:py-14">
      <article className="mx-auto max-w-4xl rounded-2xl border border-slate-200 bg-white px-5 py-8 shadow-sm sm:px-8 sm:py-10 lg:px-12">
        <Link className="text-sm font-bold text-forest-700 transition hover:text-forest-900" href="/">← Back to FindHafi</Link>
        <header className="mt-8 border-b border-slate-200 pb-7">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-forest-700">FindHafi</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{document.title}</h1>
          <p className="mt-3 text-sm text-slate-500">Effective date: {document.effectiveDate} <span aria-hidden="true">|</span> Version {document.version}</p>
        </header>
        <div className="mt-8 text-[15px] leading-7 text-slate-600"><LegalDocumentContent content={document.content} /></div>
      </article>
    </main>
  );
}

// This intentionally supports a small, predictable subset of Markdown so
// content can be edited without accepting HTML from the administration form.
export function LegalDocumentContent({ content }: { content: string }) {
  const lines = content.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index].trim();
    if (!line) {
      index += 1;
      continue;
    }

    if (line.startsWith("## ")) {
      blocks.push(<h2 className="mt-10 text-xl font-extrabold leading-7 text-ink first:mt-0" key={`heading-${index}`}>{line.slice(3)}</h2>);
      index += 1;
      continue;
    }

    if (line.startsWith("### ")) {
      blocks.push(<h3 className="mt-8 text-lg font-extrabold leading-7 text-ink" key={`subheading-${index}`}>{line.slice(4)}</h3>);
      index += 1;
      continue;
    }

    if (line.startsWith("- ") || line.startsWith("• ")) {
      const items: string[] = [];
      const listIndex = index;
      while (index < lines.length) {
        const item = lines[index].trim();
        if (!item.startsWith("- ") && !item.startsWith("• ")) break;
        items.push(item.slice(2));
        index += 1;
      }
      blocks.push(<ul className="my-4 list-disc space-y-2 pl-5 marker:text-forest-700" key={`list-${listIndex}`}>{items.map((item, itemIndex) => <li key={itemIndex}>{item}</li>)}</ul>);
      continue;
    }

    if (line.startsWith("> ")) {
      blocks.push(<aside className="my-6 rounded-r-xl border-l-4 border-forest-600 bg-forest-50 px-4 py-3 text-slate-700" key={`notice-${index}`}>{line.slice(2)}</aside>);
      index += 1;
      continue;
    }

    blocks.push(<p className="mt-4 first:mt-0" key={`paragraph-${index}`}>{line}</p>);
    index += 1;
  }

  return <>{blocks}</>;
}
