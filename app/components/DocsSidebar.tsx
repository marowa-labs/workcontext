"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { docsSections } from "../lib/docs-nav";

function RailLinks({ pathname }: { pathname: string }) {
  return (
    <>
      {docsSections.map((section) => (
        <div className="docs-rail-group" key={section.id}>
          <p className="docs-rail-title">{section.title}</p>
          <ul className="docs-rail-list">
            {section.links.map((link) => (
              <li key={link.href}>
                <Link
                  className="docs-rail-link"
                  href={link.href}
                  aria-current={pathname === link.href ? "page" : undefined}
                >
                  {link.navLabel ?? link.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}

export default function DocsSidebar() {
  const pathname = usePathname() ?? "/docs";

  return (
    <>
      <aside className="docs-rail" aria-label="Documentation">
        <RailLinks pathname={pathname} />
      </aside>

      <details className="docs-rail-mobile">
        <summary>Browse documentation</summary>
        <div className="docs-rail-mobile-body">
          <RailLinks pathname={pathname} />
        </div>
      </details>
    </>
  );
}
