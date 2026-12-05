"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowIcon, GitHubIcon, MenuIcon, WorkContextMark } from "./Icons";

const repositoryUrl = "https://github.com/marowa-labs/workcontext";

const navigation = [
  { href: "/docs", label: "Docs" },
  { href: "/docs/quickstart", label: "Quickstart" },
  { href: "/roadmap", label: "Roadmap" },
  { href: "/changelog", label: "Changelog" },
];

function isActive(pathname: string, href: string): boolean {
  if (pathname === href) {
    return true;
  }
  return href === "/docs" && pathname.startsWith("/docs/");
}

export default function SiteHeader() {
  const pathname = usePathname() ?? "/";
  return <SiteHeaderContent key={pathname} pathname={pathname} />;
}

function SiteHeaderContent({ pathname }: { pathname: string }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <header className="site-header page-width">
        <Link className="brand" href="/" aria-label="WorkContext home">
          <WorkContextMark />
          <span className="brand-name">WorkContext</span>
        </Link>

        <nav className="main-nav" aria-label="Main navigation">
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="header-actions">
          <a
            className="button button-small button-outline header-github"
            href={repositoryUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <GitHubIcon />
            <span>GitHub</span>
            <ArrowIcon diagonal />
          </a>
          <button
            className="nav-toggle"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <MenuIcon open={menuOpen} />
            <span className="sr-only">
              {menuOpen ? "Close navigation" : "Open navigation"}
            </span>
          </button>
        </div>
      </header>

      {menuOpen ? (
        <nav
          className="mobile-nav page-width"
          id="mobile-navigation"
          aria-label="Main navigation"
        >
          {navigation.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
            >
              {item.label}
              <ArrowIcon />
            </Link>
          ))}
          <a
            href={repositoryUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
            <ArrowIcon diagonal />
          </a>
        </nav>
      ) : null}
    </>
  );
}
