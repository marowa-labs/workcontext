import Link from "next/link";

export default function NotFound() {
  return (
    <main className="not-found">
      <div>
        <p className="eyebrow">404 / WRONG TURN</p>
        <h1>This page is not here.</h1>
        <p>
          WorkContext is an early open-source project. Head back to the
          homepage to see what we are building.
        </p>
        <Link className="button button-primary" href="/">
          Back to WorkContext
        </Link>
      </div>
    </main>
  );
}
