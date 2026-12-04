import { ArrowUpRight, Github } from "lucide-react";
import type { Metadata } from "next";

const repositoryUrl = "https://github.com/marowa-labs/workcontext";

export const metadata: Metadata = {
  title: "WorkContext is paused for a rebuild",
  description:
    "WorkContext is offline while we simplify the core workspace and rebuild.",
};

function WorkContextMark() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 32 32"
      fill="none"
      className="h-8 w-8 text-[#ededed]"
    >
      <path
        d="m3 6 6 19 7-12 7 12 6-19"
        stroke="currentColor"
        strokeLinecap="square"
        strokeLinejoin="miter"
        strokeWidth="4"
      />
    </svg>
  );
}

export default function HomePage() {
  return (
    <main className="min-h-svh bg-[#0a0a0b] text-[#ededed]">
      <div className="mx-auto flex min-h-svh w-full max-w-5xl flex-col px-6 sm:px-10">
        <header className="flex items-center justify-between border-b border-[#27272a] py-5">
          <div className="flex items-center gap-3">
            <WorkContextMark />
            <span className="ml-1 text-sm font-semibold tracking-tight">
              WorkContext
            </span>
          </div>
          <span className="font-mono text-[11px] tracking-wide text-[#a1a1aa]">
            PRODUCT STATUS
          </span>
        </header>

        <section className="flex flex-1 items-center py-16 sm:py-24">
          <div className="w-full max-w-4xl">
            <p className="inline-flex border border-[#3f3f46] px-2.5 py-1.5 font-mono text-[11px] tracking-wide text-[#d4d4d8]">
              PAUSED FOR REBUILD
            </p>

            <h1 className="mt-8 max-w-4xl text-balance text-[clamp(2.8rem,6vw,4rem)] font-semibold leading-[0.98] tracking-[-0.025em] text-[#f4f4f5]">
              We’re rebuilding
              {" "}
              WorkContext
              <br className="hidden lg:block" /> from scratch.
            </h1>

            <div className="mt-7 max-w-[660px] space-y-3 text-sm leading-7 text-[#a1a1aa] sm:text-base">
              <p>
                We took the current version offline to simplify the core
                workspace and fix architectural bottlenecks.
              </p>
              <p>
                Follow progress or check the open-source repo while we work on
                the next release.
              </p>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href={repositoryUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 border border-[#ededed] bg-[#ededed] px-4 text-sm font-medium text-[#111113] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0b]"
              >
                <Github aria-hidden="true" className="h-4 w-4" />
                Star / follow on GitHub
              </a>
              <a
                href={`${repositoryUrl}/releases`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2 border border-[#3f3f46] px-4 text-sm font-medium text-[#d4d4d8] transition-colors hover:border-[#71717a] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0b]"
              >
                Release notes
                <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
              </a>
            </div>

            <section
              aria-labelledby="whats-changing"
              className="mt-12 max-w-[520px] border border-[#27272a] bg-[#0e0e0f] p-5 sm:p-6"
            >
              <h2
                id="whats-changing"
                className="font-mono text-xs font-medium uppercase tracking-[0.12em] text-[#d4d4d8]"
              >
                What’s changing
              </h2>
              <ul className="mt-5 divide-y divide-[#27272a]">
                {[
                  {
                    title: "Core workspace",
                    detail: "Reduce setup and surface area",
                  },
                  {
                    title: "Reliability",
                    detail: "Make context reads dependable",
                  },
                  {
                    title: "Product direction",
                    detail: "Prioritize real problems over features",
                  },
                ].map((item) => (
                  <li
                    key={item.title}
                    className="flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                  >
                    <span className="flex items-center gap-3 text-sm text-[#d4d4d8]">
                      <span
                        aria-hidden="true"
                        className="h-1 w-1 shrink-0 bg-[#a1a1aa]"
                      />
                      {item.title}
                    </span>
                    <span className="pl-4 font-mono text-[10px] tracking-wide text-[#71717a] sm:pl-0 sm:text-right">
                      {item.detail}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#27272a] py-5 text-xs text-[#71717a]">
          <span>WorkContext is open source.</span>
          <a
            href={`${repositoryUrl}/issues`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 transition-colors hover:text-[#ededed] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Questions? Open an issue
            <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
          </a>
        </footer>
      </div>
    </main>
  );
}
