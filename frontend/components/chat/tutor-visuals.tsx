"use client";

import Image from "next/image";
import { useState } from "react";
import { API_BASE_URL } from "@/lib/api/client";
import type { TutorVisual } from "@/lib/api/types";
import { MermaidDiagram } from "@/components/chat/mermaid-diagram";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function resolveImageUrl(path: string): string {
  try {
    const apiBase = new URL(API_BASE_URL);
    const resolved = new URL(path, `${apiBase.origin}/`);
    const visualPrefix = `${apiBase.pathname.replace(/\/+$/, "")}/visuals/`;
    if (resolved.pathname.startsWith(visualPrefix)) {
      const encodedName = resolved.pathname.slice(visualPrefix.length);
      const filename = decodeURIComponent(encodedName);
      if (filename && !filename.includes("/")) return `/api/visuals/${encodeURIComponent(filename)}`;
    }
    return resolved.toString();
  } catch {
    return path;
  }
}

function isDiagram(value: unknown): value is Extract<TutorVisual, { type: "diagram" }> {
  return isRecord(value) && value.type === "diagram" && value.format === "mermaid"
    && typeof value.code === "string";
}

function isImage(value: unknown): value is Extract<TutorVisual, { type: "image" }> {
  return isRecord(value) && value.type === "image"
    && typeof value.url === "string" && typeof value.alt === "string";
}

function TutorImage({ visual }: { visual: Extract<TutorVisual, { type: "image" }> }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return <p className="visual-fallback" role="status">The tutor image could not be loaded. {visual.caption}</p>;
  }
  return (
    <figure className="tutor-image-figure">
      <Image
        src={resolveImageUrl(visual.url)}
        alt={visual.alt}
        width={1200}
        height={800}
        unoptimized
        onError={() => setFailed(true)}
      />
      {visual.caption && <figcaption>{visual.caption}</figcaption>}
    </figure>
  );
}

export function TutorVisuals({ value }: { value: unknown }) {
  if (!Array.isArray(value) || value.length === 0) return null;
  return (
    <div className="tutor-visuals">
      {value.map((visual, index) => {
        if (isDiagram(visual)) return <MermaidDiagram key={`diagram-${index}`} code={visual.code} title={visual.title} />;
        if (isImage(visual)) return <TutorImage key={`image-${index}`} visual={visual} />;
        return <p className="visual-fallback" key={`unsupported-${index}`} role="status">This visual format is not supported in this view.</p>;
      })}
    </div>
  );
}
