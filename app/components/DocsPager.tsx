"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowIcon } from "./Icons";
import { docsOrder } from "../lib/docs-nav";

export default function DocsPager() {
  const pathname = usePathname() ?? "/docs";
  const index = docsOrder.findIndex((link) => link.href === pathname);

  if (index === -1) {
    return null;
  }

  const previous = index > 0 ? docsOrder[index - 1] : undefined;
  const next = index < docsOrder.length - 1 ? docsOrder[index + 1] : undefined;

  return (
    <nav className="docs-pager" aria-label="Documentation pagination">
      {previous ? (
        <Link className="docs-pager-link" href={previous.href}>
          <span className="docs-pager-label">
            <ArrowIcon direction="left" />
            Previous
          </span>
          <span className="docs-pager-title">{previous.title}</span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link className="docs-pager-link docs-pager-next" href={next.href}>
          <span className="docs-pager-label">
            Next
            <ArrowIcon />
          </span>
          <span className="docs-pager-title">{next.title}</span>
        </Link>
      ) : null}
    </nav>
  );
}
