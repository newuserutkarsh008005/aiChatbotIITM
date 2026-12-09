import type { ReactNode } from "react";

export function SectionPlaceholder({
  eyebrow,
  title,
  description,
  icon,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  icon: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section className="section-placeholder" aria-labelledby="section-title">
      <div className="section-eyebrow">{icon}<span>{eyebrow}</span></div>
      <h1 id="section-title">{title}</h1>
      <p className="section-description">{description}</p>
      <div className="placeholder-rule" />
      <p className="placeholder-note">Workspace foundation</p>
      {children}
    </section>
  );
}
