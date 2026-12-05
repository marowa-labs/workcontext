import type { ReactNode } from "react";
import DocsPager from "../../components/DocsPager";
import DocsSidebar from "../../components/DocsSidebar";

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="page-width docs-shell">
      <DocsSidebar />
      <div className="docs-main">
        {children}
        <DocsPager />
      </div>
    </main>
  );
}
