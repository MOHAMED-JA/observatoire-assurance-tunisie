import type { ReactNode } from "react";

export function Prose({ children }: { children: ReactNode }) {
  return (
    <div className="max-w-3xl space-y-4 leading-relaxed [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:ps-6 [&_ul]:space-y-1 [&_a]:text-accent [&_a:hover]:underline [&_code]:rounded [&_code]:bg-surface-2 [&_code]:px-1">
      {children}
    </div>
  );
}
