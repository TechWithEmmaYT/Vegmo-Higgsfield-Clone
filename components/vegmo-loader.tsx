import Image from "next/image";
import { Spinner } from "@/components/ui/spinner";

export function VegmoLoader({ compact = false }: { compact?: boolean }) {
  return (
    <div
      role="status"
      className={`flex flex-col items-center justify-center gap-6 ${compact ? "py-12" : "min-h-[calc(100dvh-4rem)]"}`}
    >
      <span className="sr-only">Loading Vegmo</span>
      <div
        aria-hidden="true"
        className="flex items-center gap-3 text-3xl font-bold tracking-[-0.055em]"
      >
        <Image src="/vegmo.svg" width={44} height={44} alt="" loading="eager" />
        Vegmo
      </div>
      <Spinner aria-hidden className="size-6 text-primary-ink" />
    </div>
  );
}
