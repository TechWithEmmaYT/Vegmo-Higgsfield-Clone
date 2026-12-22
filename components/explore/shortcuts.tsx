import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { modes, studios } from "@/lib/vegmo";
import { routes } from "@/lib/routes";

const tones = [
  "text-primary-ink",
  "text-[var(--cinema)]",
  "text-[var(--ads)]",
  "text-[var(--motion)]",
];
export function Shortcuts() {
  return (
    <nav
      aria-label="Studio shortcuts"
      className="grid grid-cols-2 gap-2 md:gap-4 lg:grid-cols-4"
    >
      {modes.map((id, index) => {
        const { title, description, icon: Icon } = studios[id];
        return (
          <Link
            className="group flex items-center gap-2 rounded-xl border bg-card px-2 py-3 transition-colors hover:bg-secondary sm:gap-3 sm:p-4"
            href={routes.studio(id)}
            key={id}
          >
            <span
              className={
                "relative grid size-7 shrink-0 place-items-center rounded-lg before:absolute before:inset-0 before:rounded-[inherit] before:bg-current before:opacity-[.12] sm:size-11 sm:rounded-xl " +
                tones[index]
              }
            >
              <Icon className="size-4 sm:size-5" />
            </span>
            <span>
              <strong className="block text-[12px] font-semibold tracking-tight sm:text-[15px]">
                {title}
              </strong>
              <span className="hidden text-[13px] text-muted-foreground sm:block">
                {description}
              </span>
            </span>
            <ArrowUpRight className="ml-auto hidden size-[17px] text-muted-foreground group-hover:text-foreground sm:block" />
          </Link>
        );
      })}
    </nav>
  );
}
