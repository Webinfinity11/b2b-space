import { ka } from "@/i18n/ka";

/** Shown right after a menu click, so a slow page never looks frozen. */
export default function AdminLoading() {
  return (
    <div role="status" className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-sm text-muted">
      <span aria-hidden="true" className="size-8 animate-spin rounded-full border-[3px] border-line-strong border-t-accent" />
      {ka.common.loading}
    </div>
  );
}
