import CopyButton from "./CopyButton";

export default function CodeBlock({
  code,
  label = "shell",
  caption,
}: {
  code: string;
  label?: string;
  caption?: string;
}) {
  return (
    <figure className="code-block">
      <div className="code-block-bar">
        <span>{label}</span>
        <CopyButton text={code} />
      </div>
      <pre>
        <code>{code}</code>
      </pre>
      {caption ? <figcaption>{caption}</figcaption> : null}
    </figure>
  );
}
