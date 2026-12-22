"use client";
import Image from "next/image";
import { useEffect, useId, useState, useRef } from "react";
import { Check, ImagePlus, Video, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  roles,
  referenceLabel,
  inspectFile,
  motionModes,
  type MotionMode,
  type Editor,
  type Attachments,
} from "@/lib/references";
import { art, type Studio } from "@/lib/vegmo";
import { message } from "@/lib/utils";

export function FilePreview({
  file,
  large = false,
}: {
  file: File;
  large?: boolean;
}) {
  const image = useRef<HTMLImageElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const element = image.current || video.current;
    if (!element) return;
    const url = URL.createObjectURL(file);
    element.src = url;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && element instanceof HTMLVideoElement)
        element.pause();
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      URL.revokeObjectURL(url);
    };
  }, [file]);
  const className = large
    ? "size-full object-contain"
    : "size-full object-cover";
  if (file.type.startsWith("video"))
    return (
      <video
        ref={video}
        aria-label={file.name}
        controls={large}
        muted
        playsInline
        className={className}
      />
    );
  // Local blob URLs exist only for the lifetime of this component.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={image} alt={file.name} className={className} />;
}

const modeDetails = {
  "motion-transfer": {
    title: "Motion Transfer",
    description: "Animate your subject with the video’s motion.",
  },
  "character-swap": {
    title: "Character Swap",
    description: "Swap the character. Keep the scene and motion.",
  },
} satisfies Record<MotionMode, { title: string; description: string }>;

export function MotionModePicker({
  draft,
  edit,
}: Pick<Editor, "draft" | "edit">) {
  const selected = draft.motionMode ?? "motion-transfer";
  const id = useId();
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">Animation mode</legend>
      <div className="grid grid-cols-2 gap-2.5">
        {motionModes.map((mode) => (
          <label key={mode} className="group relative cursor-pointer">
            <input
              type="radio"
              name={id}
              value={mode}
              checked={selected === mode}
              onChange={() => edit({ motionMode: mode })}
              aria-describedby={selected === mode ? id : undefined}
              className="peer sr-only"
            />
            <span className="relative isolate flex aspect-[1.65] items-end overflow-hidden rounded-xl bg-media px-2.5 pb-2 text-on-media ring-1 ring-border transition-shadow peer-checked:ring-2 peer-checked:ring-primary peer-checked:ring-offset-1 peer-checked:ring-offset-card peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ring">
              <Image
                src={art(mode)}
                alt=""
                fill
                unoptimized
                loading="eager"
                className="-z-20 object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
              />
              <span className="absolute inset-0 -z-10 bg-linear-to-t from-black/95 via-black/15 to-transparent" />
              <span className="text-[13px] leading-4 font-semibold tracking-tight">
                {modeDetails[mode].title}
              </span>
              {selected === mode && (
                <span className="absolute top-2 right-2 grid size-[18px] place-items-center rounded-full bg-primary text-primary-foreground shadow-sm">
                  <Check aria-hidden size={12} strokeWidth={3} />
                </span>
              )}
            </span>
          </label>
        ))}
      </div>
      <p
        id={id}
        aria-live="polite"
        className="mt-2.5 text-xs leading-relaxed text-pretty text-muted-foreground"
      >
        {modeDetails[selected].description}
      </p>
    </fieldset>
  );
}

export function ReferenceInputs({
  studio,
  files,
  attach,
  motionMode,
}: { studio: Studio; motionMode?: MotionMode } & Attachments) {
  const [error, warn] = useState("");
  const [loading, read] = useState(false);
  return (
    <fieldset disabled={loading} className="grid gap-2">
      <legend className="mb-2 text-[13px] font-semibold">
        {studio === "ads-studio" ? "Product photos" : "References"}{" "}
        {studio === "create-video" && (
          <span className="font-normal text-muted-foreground"> · Optional</span>
        )}
      </legend>
      <div className="flex gap-2">
        {roles[studio].map((role) => {
          const motion = role === "Movement video";
          const label = referenceLabel(role, motionMode);
          const Icon = motion ? Video : ImagePlus;
          const file = files[role];
          return (
            <div
              key={role}
              className="relative h-[108px] flex-1 overflow-hidden rounded-xl bg-secondary"
            >
              {file ? (
                <>
                  <FilePreview file={file} />
                  <span className="absolute bottom-0 left-0 rounded-tr-md bg-black/70 px-2 py-1 text-xs text-white">
                    {label}
                  </span>
                  <Button
                    variant="secondary"
                    size="icon-sm"
                    className="absolute top-1 right-1"
                    aria-label={"Remove " + label}
                    onClick={() => attach(role)}
                  >
                    <X />
                  </Button>
                </>
              ) : (
                <label className="flex h-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-input/70 text-xs font-medium hover:bg-accent focus-within:ring-2 focus-within:ring-ring focus-within:ring-inset">
                  <Icon size={21} className="text-muted-foreground" />
                  {label}
                  <input
                    type="file"
                    className="sr-only"
                    accept={
                      motion
                        ? "video/mp4,video/quicktime"
                        : "image/png,image/jpeg,image/webp"
                    }
                    onChange={async (event) => {
                      const input = event.currentTarget;
                      const asset = input.files?.[0];
                      if (!asset) return;
                      input.value = "";
                      warn("");
                      read(true);
                      try {
                        const duration = await inspectFile(asset, motion);
                        attach(role, asset, duration);
                      } catch (e) {
                        warn(message(e));
                      } finally {
                        read(false);
                      }
                    }}
                  />
                </label>
              )}
            </div>
          );
        })}
      </div>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      {studio === "motion-transfer" && (
        <p className="text-xs text-muted-foreground">
          MP4 or MOV · {motionMode === "character-swap" ? "4–10" : "2–10"}{" "}
          seconds · Up to 100 MB
          <span className="mt-1 block">
            Seedance may reject photos or clips showing real people.
          </span>
        </p>
      )}
    </fieldset>
  );
}
