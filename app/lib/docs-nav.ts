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
          "Capture one real checkpoint and resume it in another coding agent in under five minutes.",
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
          "capture, list, and resume: options, exit behavior, file locations, and output.",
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
          "Hand work between Claude Code, Codex, OpenCode, Cursor, and anything else that reads Markdown.",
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

export function findDocsIndex(pathname: string): number {
  return docsOrder.findIndex((link) => link.href === pathname);
}
