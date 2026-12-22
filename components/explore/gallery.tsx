"use client";
import { useState } from "react";
import { Bookmark, Search, ArrowUpRight, Clapperboard } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { art, examples, studios } from "@/lib/vegmo";
import { routes } from "@/lib/routes";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PreviewVideo } from "@/components/preview-video";
import { useBookmarks } from "@/hooks/use-bookmarks";

const categories = ["All", ...new Set(examples.map((e) => e.category))];
export function Gallery() {
  const [category, select] = useState("All");
  const [query, search] = useState("");
  const [savedOnly, filterSaved] = useState(false);
  const { saved, toggle, error } = useBookmarks();
  const results = examples.filter(
    (e) =>
      (category === "All" || e.category === category) &&
      (!savedOnly || saved.includes(e.id)) &&
      [e.title, e.category, e.prompt, studios[e.studio].title]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <section className="pt-4">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h2 className="mr-2 text-[22px] font-semibold tracking-tight">
          Explore
        </h2>
        <Carousel
          aria-label="Explore categories"
          opts={{ align: "start", slidesToScroll: "auto" }}
          className="order-last min-w-0 w-full max-md:px-10 xl:order-none xl:w-auto"
        >
          <CarouselContent className="-ml-1">
            {categories.map((name) => (
              <CarouselItem key={name} className="basis-auto pl-1">
                <Button
                  variant="ghost"
                  aria-pressed={category === name}
                  className="h-9 rounded-full focus-visible:ring-inset text-[13px] text-muted-foreground hover:text-foreground aria-pressed:bg-foreground aria-pressed:text-background"
                  onClick={() => select(name)}
                >
                  {name}
                </Button>
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious
            aria-label="Previous categories"
            size="icon-lg"
            className="left-0 rounded-full md:hidden"
          />
          <CarouselNext
            aria-label="Next categories"
            size="icon-lg"
            className="right-0 rounded-full md:hidden"
          />
        </Carousel>
        <div className="relative ml-auto w-[min(45%,235px)]">
          <Search
            size={16}
            className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            className="h-9 rounded-full border-border bg-card pl-9 text-sm dark:bg-card"
            value={query}
            onChange={(e) => search(e.target.value)}
            aria-label="Search examples"
            placeholder="Search"
          />
        </div>
        <Button
          size="icon-lg"
          variant="outline"
          aria-pressed={savedOnly}
          title="Saved examples"
          aria-label="Saved examples"
          className="rounded-full aria-pressed:text-primary-ink"
          onClick={() => filterSaved(!savedOnly)}
        >
          <Bookmark fill={savedOnly ? "currentColor" : "none"} />
        </Button>
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="grid grid-cols-2 gap-2 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
        {results.map((e) => (
          <article
            key={e.id}
            className="media-well group relative isolate aspect-[4/3] sm:aspect-[1.57]"
          >
            <Link
              href={routes.studio(e.studio, e.id)}
              aria-label={"Open " + e.title + " in " + studios[e.studio].title}
              className="absolute inset-0 outline-offset-[-3px]"
            >
              {e.video ? (
                <PreviewVideo
                  src={e.video}
                  poster={art(e.id)}
                  label={e.title}
                />
              ) : (
                <Image
                  src={art(e.id)}
                  unoptimized
                  alt=""
                  fill
                  className="object-cover group-hover:scale-105 motion-safe:transition-transform motion-safe:duration-500"
                />
              )}
              <span className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-linear-to-t from-black/80 to-transparent px-3 pt-10 pb-3 text-xs">
                <span className="flex items-center gap-1.5">
                  <Clapperboard size={14} />
                  {e.seconds}s
                </span>
                <span className="flex items-center gap-1 font-medium opacity-0 group-hover:opacity-100 group-focus-within:opacity-100">
                  Use prompt <ArrowUpRight size={14} />
                </span>
              </span>
            </Link>
            <Button
              className="absolute top-2 right-2 rounded-full bg-black/35 text-white hover:bg-black/70 aria-pressed:text-primary"
              variant="ghost"
              size="icon-lg"
              aria-label={"Save " + e.title}
              aria-pressed={saved.includes(e.id)}
              onClick={() => toggle(e.id)}
            >
              <Bookmark fill={saved.includes(e.id) ? "currentColor" : "none"} />
            </Button>
          </article>
        ))}
      </div>
      {!results.length && (
        <div className="grid justify-items-center gap-3 py-16">
          <p>
            {savedOnly && !saved.length
              ? "Bookmark an example to save it on this device."
              : "No examples match your filters."}
          </p>
          <Button
            variant="secondary"
            onClick={() => {
              search("");
              select("All");
              filterSaved(false);
            }}
          >
            Show all examples
          </Button>
        </div>
      )}
    </section>
  );
}
