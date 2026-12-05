import Link from "next/link";
import { GitHubIcon, WorkContextMark } from "./Icons";

export const repositoryUrl = "https://github.com/marowa-labs/workcontext";

export default function SiteFooter() {
  return (
    <footer className="site-footer page-width">
      <Link className="footer-brand" href="/" aria-label="WorkContext home">
        <WorkContextMark />
        <span>WorkContext</span>
      </Link>
      <p>Free and open source. Early, and being built in public.</p>
      <div className="footer-links">
        <Link href="/docs">Docs</Link>
        <Link href="/roadmap">Roadmap</Link>
        <Link href="/changelog">Changelog</Link>
        <a
          href={`${repositoryUrl}/blob/main/LICENSE`}
          target="_blank"
          rel="noopener noreferrer"
        >
          MIT license
        </a>
        <a
          href={repositoryUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WorkContext on GitHub"
        >
          <GitHubIcon />
        </a>
      </div>
    </footer>
  );
}
