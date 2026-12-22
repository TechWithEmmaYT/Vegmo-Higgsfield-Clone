import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Gallery } from "@/components/explore/gallery";
import { Shortcuts } from "@/components/explore/shortcuts";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { routes } from "@/lib/routes";
import { art, modes, studios } from "@/lib/vegmo";

const descriptions = {
  "create-video": "Bring any idea to life with sound and motion.",
  "cinema-studio": "Choose your lens, lighting and camera moves.",
  "ads-studio": "Turn product photos into video ads.",
  "motion-transfer": "Make a character move like your reference.",
};

const arrowClass =
  "top-[22%] bottom-auto z-10 my-0 rounded-full border-white/20 bg-black/55 text-white backdrop-blur-md hover:bg-black/80 disabled:hidden xl:top-[32%]";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-[2000px] space-y-4 px-4 pt-3 pb-16 md:px-7 md:pt-5">
      <h1 className="sr-only">Explore Vegmo</h1>
      <FeaturedStudios />
      <Shortcuts />
      <Gallery />
    </main>
  );
}

function FeaturedStudios() {
  return (
    <Carousel aria-label="Featured studios" opts={{ align: "start" }}>
      <CarouselContent>
        {modes.map((mode, index) => {
          const studio = studios[mode];
          return (
            <CarouselItem
              key={mode}
              aria-label={`${index + 1} of ${modes.length}`}
              className="basis-[90%] sm:basis-1/2 lg:basis-1/3"
            >
              <Link
                href={routes.studio(
                  mode,
                  mode === "create-video" ? "orbit" : undefined,
                )}
                draggable={false}
                className="media-well group relative isolate flex h-full min-h-64 flex-col justify-end p-5 outline-offset-[-3px] select-none xl:min-h-[min(22vw,400px)] xl:p-7"
              >
                <Image
                  src={art(studio.art)}
                  alt=""
                  fill
                  unoptimized
                  draggable={false}
                  loading={index < 3 ? "eager" : "lazy"}
                  className="-z-20 object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                />
                <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/90 via-black/25 to-transparent" />
                <h2 className="text-[clamp(1.8rem,2.55vw,3.5rem)] leading-tight font-bold tracking-[-0.05em]">
                  {studio.heading}
                </h2>
                <p className="mt-1 mb-4 text-[13px] text-white/90 xl:text-sm">
                  {descriptions[mode]}
                </p>
                <span className="flex h-9 items-center gap-2 self-start rounded-lg bg-on-media px-3.5 text-[13px] font-semibold text-media group-hover:bg-primary">
                  {mode === "create-video" ? "Try Seedance" : studio.action}
                  <ArrowUpRight size={16} />
                </span>
              </Link>
            </CarouselItem>
          );
        })}
      </CarouselContent>
      <CarouselPrevious
        aria-label="Previous studio"
        variant="secondary"
        size="icon"
        className={`left-2 ${arrowClass}`}
      />
      <CarouselNext
        aria-label="Next studio"
        variant="secondary"
        size="icon"
        className={`right-2 ${arrowClass}`}
      />
    </Carousel>
  );
}
