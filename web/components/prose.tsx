import { Children, isValidElement, type ReactElement, type ReactNode } from "react";

export function Prose({ children }: { children: ReactNode }) {
  return (
    <div className="max-w-3xl space-y-4 leading-relaxed [&_h2]:mt-10 [&_h2:first-child]:mt-0 [&_h2]:font-display [&_h2]:text-lg [&_h2]:font-medium [&_h2]:tracking-tight [&_ul]:list-disc [&_ul]:ps-6 [&_ul]:space-y-1 [&_a]:text-accent [&_a]:underline [&_a]:decoration-accent/40 [&_a]:underline-offset-2 [&_a:hover]:decoration-accent [&_code]:rounded [&_code]:bg-surface-2 [&_code]:px-1">
      {children}
    </div>
  );
}

/** Coupe un texte à chaque titre (h2) : une partie par titre, pour l'afficher en onglets. */
export function proseParts(prose: ReactElement<{ children: ReactNode }>): { id: string; label: string; content: ReactNode[] }[] {
  const out: { id: string; label: string; content: ReactNode[] }[] = [];
  for (const el of Children.toArray(prose.props.children)) {
    if (isValidElement<{ children: ReactNode }>(el) && el.type === "h2") out.push({ id: `p${out.length + 1}`, label: Children.toArray(el.props.children).join(""), content: [el] });
    else out.at(-1)?.content.push(el);
  }
  return out;
}
