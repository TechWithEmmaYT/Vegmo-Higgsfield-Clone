import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { art, examples, type Studio } from "@/lib/vegmo";
import { routes } from "@/lib/routes";
import {
  roles,
  referenceLabel,
  type Editor,
  type References,
} from "@/lib/references";
import { FilePreview } from "./attachments";
import { PreviewVideo } from "../preview-video";
import { Direction } from "./direction";

function Guide({ motion, swap }: { motion: boolean; swap: boolean }) {
  const steps = swap
    ? [
        [
          "wolf",
          "Choose a new character",
          "Upload a clear photo of the character you want to add.",
        ],
        [
          "dance",
          "Add the original video",
          "Choose a 4–10 second clip with one clear main character.",
        ],
        [
          "character-swap",
          "Keep the scene",
          "Generate the swap with the original camera movement, lighting and action.",
        ],
      ]
    : motion
      ? [
          [
            "bloom",
            "Choose your subject",
            "Upload one clear photo of your subject.",
          ],
          [
            "dance",
            "Add a movement",
            "Upload a 2–10 second MP4 or MOV showing the movement.",
          ],
          [
            "surf",
            "Direct the action",
            "Add optional instructions or generate with the movement as shown.",
          ],
        ]
      : [
          ["bloom", "Add references", "Start with an image or just a prompt."],
          [
            "race",
            "Direct your shot",
            "Describe the action and choose your settings.",
          ],
          [
            "whale",
            "Generate and export",
            "Review your clip and download the MP4.",
          ],
        ];
  return (
    <div className="py-6 lg:py-12">
      <h2 className="text-center text-[clamp(20px,2.2vw,36px)] font-bold tracking-[-0.045em]">
        {swap
          ? "Swap a character in three steps"
          : motion
            ? "Transfer motion in three steps"
            : "Create a video in three steps"}
      </h2>
      <div className="mt-8 grid gap-3 lg:grid-cols-3">
        {steps.map(([id, title, description], i) => (
          <div key={id} className="overflow-hidden rounded-2xl border bg-card">
            <Image
              src={art(id)}
              loading="eager"
              alt=""
              width={420}
              height={235}
              unoptimized
              className="aspect-video w-full object-cover"
            />
            <div className="p-4">
              <span className="mb-3 grid size-6 place-items-center rounded-full bg-accent text-xs font-semibold">
                {i + 1}
              </span>
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1 text-[13px] leading-5 text-muted-foreground">
                {description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Stage(editor: Editor & { files: References }) {
  const { studio, files, draft } = editor;
  const example = examples.find((e) => e.id === draft.example);
  const attached = roles[studio].flatMap((role) => {
    const file = files[role];
    return file ? [{ role, file }] : [];
  });
  const direction = studio === "cinema-studio" || studio === "ads-studio";
  return (
    <div className="mx-auto grid w-full max-w-5xl gap-6">
      {!!attached.length ? (
        <div className="grid grid-flow-col auto-cols-fr gap-2">
          {attached.map(({ role, file }) => (
            <figure key={role}>
              <div className="media-well relative h-[clamp(160px,32vh,400px)]">
                <FilePreview large file={file} />
              </div>
              <figcaption className="mt-2 text-center text-xs text-muted-foreground">
                {referenceLabel(role, draft.motionMode)}
              </figcaption>
            </figure>
          ))}
        </div>
      ) : example ? (
        <figure>
          <div className="media-well relative aspect-video max-h-[48vh]">
            {example.video ? (
              <PreviewVideo
                src={example.video}
                poster={art(example.id)}
                label={example.title}
                controls
              />
            ) : (
              <Image
                src={art(example.id)}
                loading="eager"
                alt={example.title}
                fill
                unoptimized
                className="object-contain"
              />
            )}
          </div>
          <figcaption className="mt-2 text-sm text-muted-foreground">
            {example.title} ·{" "}
            {example.video ? "Example clip" : "Prompt inspiration"}
          </figcaption>
        </figure>
      ) : (
        !direction && (
          <Guide
            motion={studio === "motion-transfer"}
            swap={draft.motionMode === "character-swap"}
          />
        )
      )}
      {direction ? (
        <Direction {...editor} />
      ) : (
        <StudioExamples studio={studio} />
      )}
    </div>
  );
}

function StudioExamples({ studio }: { studio: Studio }) {
  const picks = examples.filter((e) => e.studio === studio).slice(0, 4);
  return (
    <section>
      <h2 className="mb-3 text-base font-semibold">Try an example</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {picks.map((e) => (
          <Link
            key={e.id}
            href={routes.studio(studio, e.id)}
            className="media-well relative isolate flex aspect-video items-end"
          >
            <Image
              src={art(e.id)}
              fill
              alt=""
              unoptimized
              className="-z-10 object-cover"
            />
            <span className="flex w-full justify-between bg-linear-to-t from-black/80 px-3 pt-5 pb-2 text-xs font-medium">
              {e.title}
              <ArrowUpRight size={15} />
            </span>
          </Link>
        ))}
      </div>
      <Link
        href={routes.home}
        className="mt-5 inline-flex items-center gap-1 text-[13px] text-muted-foreground hover:text-foreground"
      >
        Explore more examples
        <ArrowUpRight size={14} />
      </Link>
    </section>
  );
}
