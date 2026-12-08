export interface DocsLink {
  title: string;
  href: string;
  summary: string;
  navLabel?: string;
}

export interface DocsSection {
  id: string;
  title: string;
  links: DocsLink[];
}

export const docsSections: DocsSection[] = [
  {
    id: "start",
    title: "Start here",
    links: [
      {
        title: "Overview",
        href: "/docs",
        summary:
          "What WorkContext is, the job it is being tested against, and what it deliberately is not.",
      },
      {
        title: "Installation",
        href: "/docs/install",
        summary:
          "Install the CLI with npm, Bun, Homebrew, PowerShell, or straight from source.",
      },
      {
        title: "Quickstart",
        href: "/docs/quickstart",
        summary:
          "Install the CLI, select a real task, and review the checkpoint before saving.",
      },
    ],
  },
  {
    id: "reference",
    title: "Reference",
    links: [
      {
        title: "The handoff file",
        href: "/docs/handoff",
        summary:
          "Every section of the generated checkpoint, where each value comes from, and what is never included.",
      },
      {
        title: "Command reference",
        href: "/docs/cli",
        summary:
          "Source CLI commands for capture, watch, sessions, delivery, storage, and resume.",
      },
      {
        title: "Session capture",
        href: "/docs/session-capture",
        summary:
          "Select a Claude Code or Codex session and review bounded excerpts before saving.",
      },
      {
        title: "Agent delivery",
        href: "/docs/delivery",
        summary:
          "Send a reviewed checkpoint to a supported agent waiting on a local receive call.",
      },
    ],
  },
  {
    id: "practice",
    title: "Practice",
    links: [
      {
        title: "Switching agents",
        href: "/docs/agents",
        summary:
          "Continue with another agent using a file, pasted checkpoint, or local receiver.",
      },
      {
        title: "Claude Code plugin",
        href: "/docs/plugin",
        summary:
          "Draft and save a reviewed checkpoint from a Claude Code session with an explicit approval step.",
      },
      {
        title: "Writing a handoff",
        href: "/docs/writing",
        summary:
          "What belongs in each field, what to leave out, and how to keep a checkpoint trustworthy.",
      },
    ],
  },
  {
    id: "trust",
    title: "Trust",
    links: [
      {
        title: "Privacy and data",
        href: "/docs/privacy",
        summary:
          "What is read, what is stored, what is shared, and how to delete it.",
      },
      {
        title: "FAQ and limits",
        href: "/docs/faq",
        summary:
          "Honest answers about agent detection, automatic capture, teams, and known gaps.",
      },
    ],
  },
];

export const docsOrder: DocsLink[] = docsSections.flatMap((section) => section.links);

// Cards on /docs: every guide except the overview, with Start here links last.
export function docsCardLinks(
  sections: readonly DocsSection[] = docsSections,
): DocsLink[] {
  const overview = sections[0];
  if (!overview) return [];
  return sections
    .filter((section) => section.id !== "start")
    .flatMap((section) => section.links)
    .concat(overview.links.filter((link) => link.href !== "/docs"));
}

export function findDocsIndex(pathname: string): number {
  return docsOrder.findIndex((link) => link.href === pathname);
}
