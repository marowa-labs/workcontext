import type { ReactNode } from "react";
import DocsPager from "../../components/DocsPager";
import DocsSidebar from "../../components/DocsSidebar";
import { publishedCliVersion } from "../../lib/cli-version";

export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="page-width docs-shell">
      <DocsSidebar />
      <div className="docs-main">
        <p>
          These guides describe the published CLI <code>{publishedCliVersion}</code>. See{" "}
          <a href="/docs/install">installation</a> and the{" "}
          <a href="https://github.com/marowa-labs/workcontext/blob/main/cli/README.md">CLI guide</a>{" "}
          for complete command details.
        </p>
        {children}
        <DocsPager />
      </div>
    </main>
  );
}
