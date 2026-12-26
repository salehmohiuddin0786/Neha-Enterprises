"use client";

export function HighlightText({ text, query }) {
  const source = String(text || "");
  const q = String(query || "").trim();
  if (!q) return <>{source}</>;

  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escaped})`, "ig");
  const parts = source.split(regex);

  return (
    <>
      {parts.map((part, idx) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark
            key={`${part}-${idx}`}
            className="bg-tertiary text-on-tertiary rounded-[4px] px-0.5"
          >
            {part}
          </mark>
        ) : (
          <span key={`${part}-${idx}`}>{part}</span>
        )
      )}
    </>
  );
}
