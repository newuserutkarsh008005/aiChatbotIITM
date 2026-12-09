"use client";

import { useId, useEffect, useState } from "react";
import { useTheme } from "next-themes";

export function MermaidDiagram({ code, title = "Tutor diagram" }: { code: string; title?: string }) {
  const reactId = useId();
  const diagramId = `tutor-diagram-${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const { resolvedTheme } = useTheme();
  const [result, setResult] = useState<{ code: string; svg?: string; error?: boolean } | null>(null);

  useEffect(() => {
    let cancelled = false;
    void import("mermaid").then(async ({ default: mermaid }) => {
      mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme: resolvedTheme === "dark" ? "dark" : "neutral" });
      const rendered = await mermaid.render(diagramId, code);
      if (!cancelled) setResult({ code, svg: rendered.svg });
    }).catch(() => {
      if (!cancelled) setResult({ code, error: true });
    });
    return () => { cancelled = true; };
  }, [code, diagramId, resolvedTheme]);

  const currentResult = result?.code === code ? result : null;
  if (currentResult?.error) {
    return (
      <figure className="mermaid-fallback">
        <figcaption>{title} · diagram preview unavailable</figcaption>
        <pre><code>{code}</code></pre>
      </figure>
    );
  }

  return (
    <figure className="mermaid-figure">
      <figcaption>{title}</figcaption>
      {currentResult?.svg ? <div className="mermaid-canvas" role="img" aria-label={title} dangerouslySetInnerHTML={{ __html: currentResult.svg }} /> : <div className="mermaid-loading" aria-label="Rendering diagram" />}
    </figure>
  );
}
