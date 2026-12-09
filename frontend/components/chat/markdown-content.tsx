"use client";

import { Children, isValidElement, useRef, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { Check, Copy } from "lucide-react";
import { MermaidDiagram } from "@/components/chat/mermaid-diagram";

function textContent(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textContent).join("");
  if (isValidElement<{ children?: ReactNode }>(node)) return textContent(node.props.children);
  return "";
}

function CodeBlock({ children, showCopyAction = true }: { children: ReactNode; showCopyAction?: boolean }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  async function copyCode() {
    const code = frameRef.current?.querySelector("code")?.textContent;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="code-block" ref={frameRef}>
      <div className="code-block-toolbar">
        <span>Code</span>
        {showCopyAction && (
          <button type="button" className="copy-code-button" onClick={copyCode} aria-label={copied ? "Code copied" : "Copy code"}>
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? "Copied" : "Copy"}
          </button>
        )}
      </div>
      <pre>{children}</pre>
    </div>
  );
}

export function MarkdownContent({ content, showCodeActions = true }: { content: string; showCodeActions?: boolean }) {
  return (
    <div className="markdown-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeHighlight, rehypeKatex]}
        components={{
          pre: ({ children }) => {
            const codeNode = Children.toArray(children).find(isValidElement);
            if (codeNode && isValidElement<{ className?: string; children?: ReactNode }>(codeNode)) {
              if (codeNode.props.className?.split(" ").includes("language-mermaid")) {
                return <MermaidDiagram code={textContent(codeNode.props.children)} />;
              }
            }
            return <CodeBlock showCopyAction={showCodeActions}>{children}</CodeBlock>;
          },
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noreferrer noopener">{children}</a>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
