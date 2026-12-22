"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  FolderClosed,
  Menu,
  Sun,
  Moon,
  Diamond,
  UserRound,
} from "lucide-react";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogClose,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { routes } from "@/lib/routes";
import { modes, studios } from "@/lib/vegmo";
import { useSession } from "./app-shell";

const links = [
  { title: "Explore", href: routes.home },
  ...modes.map((id) => ({ title: studios[id].title, href: routes.studio(id) })),
];
export function Navigation() {
  const path = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const { account, inspect, signIn } = useSession();
  const balance = (account?.creditBalance ?? 0).toLocaleString("en-US");
  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-1 border-b bg-background/95 px-3 backdrop-blur-xl sm:px-7">
      <Dialog>
        <DialogTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label="Open navigation"
              className="lg:hidden"
            />
          }
        >
          <Menu className="size-5" />
        </DialogTrigger>
        <DialogContent className="max-h-[90dvh] gap-1 overflow-auto">
          <DialogTitle className="mb-4">Vegmo</DialogTitle>
          {[
            ...links,
            { title: "My Creations", href: routes.creations },
            { title: "Pricing", href: routes.pricing },
          ].map((item) => (
            <DialogClose
              key={item.href}
              render={<Link href={item.href} />}
              nativeButton={false}
              aria-current={path === item.href ? "page" : undefined}
              className="rounded-xl px-3 py-3 font-medium hover:bg-secondary aria-[current=page]:bg-selection aria-[current=page]:text-primary-ink"
            >
              {item.title}
            </DialogClose>
          ))}
        </DialogContent>
      </Dialog>
      <Link
        href={routes.home}
        className="mr-auto flex items-center sm:mr-4 gap-2 text-[21px] font-bold tracking-[-0.055em] xl:mr-8"
      >
        <Image src="/vegmo.svg" width={32} height={32} alt="" />
        <span className={account ? "hidden min-[380px]:inline" : undefined}>
          Vegmo
        </span>
      </Link>
      <nav
        className="hidden h-full items-center gap-5 lg:flex xl:gap-7"
        aria-label="Main"
      >
        {links.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="relative flex h-full items-center text-[13px] font-medium text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-0 aria-[current=page]:after:bottom-0 aria-[current=page]:after:h-0.5 aria-[current=page]:after:bg-primary xl:text-sm"
            aria-current={path === item.href ? "page" : undefined}
          >
            {item.title}
          </Link>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-0.5 sm:gap-2">
        {account ? (
          <Link
            href={routes.pricing}
            title="Credits and plans"
            aria-label={balance + " credits available. View plans"}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-secondary px-2.5 text-[13px] font-medium tabular-nums hover:bg-accent sm:px-3"
          >
            <Diamond className="size-4 text-primary-ink" aria-hidden="true" />
            <span aria-live="polite">
              {balance}
              <span className="hidden sm:inline"> credits</span>
            </span>
          </Link>
        ) : (
          <Link
            href={routes.pricing}
            className="hidden items-center gap-1.5 rounded-lg bg-secondary px-3 py-2 text-[13px] font-medium hover:bg-accent sm:flex"
          >
            <Diamond size={15} />
            Pricing
          </Link>
        )}
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label="Switch theme"
          title="Switch theme"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        >
          <Sun className="hidden size-[18px] dark:block" />
          <Moon className="size-[18px] dark:hidden" />
        </Button>
        <Button
          nativeButton={false}
          variant="ghost"
          size="icon-lg"
          aria-label="My Creations"
          title="My Creations"
          render={<Link href={routes.creations} />}
        >
          <FolderClosed className="size-[18px]" />
        </Button>
        {account ? (
          <Button size="icon-lg" aria-label="Account" onClick={inspect}>
            <UserRound />
          </Button>
        ) : (
          <Button
            className="ml-1 h-9 px-4 text-[13px] font-semibold"
            onClick={() => signIn()}
          >
            Sign in
          </Button>
        )}
      </div>
    </header>
  );
}
