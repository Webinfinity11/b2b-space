import type { ReactNode } from "react";
import { PageHeader } from "@/components/ui/Card";

/** Catalog page frame: the same title block as the rest of the workspace. */
export function CatalogShell({ title, text, children }: { title: string; text: string; children: ReactNode; tiles?: number[] }) {
  return (
    <>
      <PageHeader title={title} text={text} />
      {children}
    </>
  );
}
