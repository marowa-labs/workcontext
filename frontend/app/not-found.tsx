import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-svh items-center bg-[#0a0a0b] px-6 text-[#ededed]">
      <div className="mx-auto w-full max-w-3xl">
        <p className="font-mono text-xs tracking-wide text-[#a1a1aa]">
          404 / PAUSED FOR REBUILD
        </p>
        <h1 className="mt-6 text-4xl font-semibold tracking-tight sm:text-5xl">
          This page isn’t available.
        </h1>
        <p className="mt-5 max-w-xl text-sm leading-7 text-[#a1a1aa] sm:text-base">
          WorkContext is offline while we rebuild. Head back to the homepage for
          the latest update.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex min-h-11 items-center border border-[#ededed] bg-[#ededed] px-4 text-sm font-medium text-[#111113] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0a0b]"
        >
          Back to homepage
        </Link>
      </div>
    </main>
  );
}
