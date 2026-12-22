import Image from "next/image";
import { useState } from "react";
import { FilePreview } from "./attachments";
import { Check, Package, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  adTemplates,
  productRoles,
  commercials,
  creatorAds,
  adCategory,
  voiceStyles,
  type AdTemplate,
} from "@/lib/video/ads";
import { art } from "@/lib/vegmo";
import type { Editor, References } from "@/lib/references";
import { SettingSelect } from "./output-settings";

type AdEditor = Pick<Editor, "draft" | "edit">;

const categories = [
  {
    id: "creator",
    label: "UGC & Creator Ads",
    icon: Video,
    choices: creatorAds,
  },
  {
    id: "product",
    label: "Product commercials",
    icon: Package,
    choices: commercials,
  },
];

export function AdTemplates({ draft, edit }: AdEditor) {
  const category = adCategory(draft);
  const creator = category === "creator";
  return (
    <section className="grid min-w-0 gap-4">
      <h2 className="text-xl font-semibold tracking-tight">Ad templates</h2>
      <Tabs
        value={category}
        onValueChange={(next) => {
          if (next === category || (next !== "creator" && next !== "product"))
            return;
          // Keep edited directions with their own tab, including when no card is selected.
          edit({
            adMode: next,
            template: draft.otherAd?.template,
            prompt: draft.otherAd?.prompt ?? "",
            otherAd: { template: draft.template, prompt: draft.prompt },
            example: undefined,
          });
        }}
        className="gap-4"
      >
        <TabsList
          aria-label="Ad category"
          className="w-full rounded-xl bg-secondary p-1 group-data-horizontal/tabs:h-11 lg:w-fit"
        >
          {categories.map(({ id, label, icon: Icon }) => (
            <TabsTrigger
              key={id}
              value={id}
              className="rounded-lg px-1 text-xs data-active:shadow-sm sm:px-4 sm:text-sm"
            >
              <Icon className="hidden sm:block" />
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <p
          aria-live="polite"
          className="text-xs leading-relaxed text-muted-foreground"
        >
          {draft.template
            ? "Gemini uses the selected image as a style guide. Select it again to clear it."
            : creator
              ? "Gemini will plan an original presenter for your product. Choose a template to guide the look."
              : "Only your product will appear. Choose a template to guide lighting and camera movement."}
        </p>
        {categories.map(({ id, choices }) => (
          <TabsContent
            key={id}
            value={id}
            className="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4"
          >
            {(Object.keys(choices) as AdTemplate[]).map((label) => {
              const item = adTemplates[label];
              const selected = draft.template === label;
              return (
                <Button
                  key={label}
                  variant="ghost"
                  aria-pressed={selected}
                  onClick={() => {
                    edit({
                      adMode: category,
                      template: selected ? undefined : label,
                      prompt: selected
                        ? draft.prompt === item.prompt
                          ? ""
                          : draft.prompt
                        : item.prompt,
                      example: undefined,
                    });
                  }}
                  className="group relative isolate aspect-square h-auto w-full items-end justify-start overflow-hidden rounded-xl bg-media p-0 text-left whitespace-normal text-on-media hover:text-on-media aria-pressed:ring-2 aria-pressed:ring-primary-ink aria-pressed:ring-offset-2 aria-pressed:ring-offset-card sm:aspect-[6/5]"
                >
                  <Image
                    src={art(item.image)}
                    fill
                    alt=""
                    unoptimized
                    loading="eager"
                    className="-z-20 object-cover motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:scale-105"
                  />
                  <span className="absolute inset-0 -z-10 bg-linear-to-t from-media/95 via-media/10 to-transparent" />
                  <span className="p-3 text-[13px] leading-tight font-semibold sm:p-4 sm:text-base">
                    {label}
                  </span>
                  {selected && (
                    <span className="absolute top-2 right-2 rounded-full bg-primary p-1 text-primary-foreground">
                      <Check strokeWidth={3} />
                    </span>
                  )}
                </Button>
              );
            })}
          </TabsContent>
        ))}
      </Tabs>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Choosing a new template replaces your creative direction. Your uploaded
        photos define the product.
      </p>
    </section>
  );
}

export function CreatorFields({ draft, edit }: AdEditor) {
  const { settings, audio } = draft;
  const update = (change: Record<string, string>) =>
    edit({ settings: { ...settings, ...change } });
  return (
    <fieldset className="grid gap-3 border-t pt-3">
      <legend className="pr-2 font-semibold">Creator details</legend>
      <label>
        Presenter appearance
        <Input
          className="mt-1"
          maxLength={240}
          placeholder="Optional, e.g. short curls and gold hoops"
          value={settings.Appearance ?? ""}
          onChange={(e) => update({ Appearance: e.target.value })}
        />
      </label>
      {audio ? (
        <>
          <div className="grid grid-cols-2 gap-2">
            <SettingSelect
              label="Voice"
              options={voiceStyles}
              value={settings.Voice || "Natural"}
              onChange={(Voice) => update({ Voice })}
            />
            <label className="grid min-w-0 gap-1.5 text-xs text-muted-foreground">
              Language
              <Input
                className="h-10 text-sm text-foreground"
                maxLength={60}
                placeholder="Auto"
                value={settings.Language ?? ""}
                onChange={(e) => update({ Language: e.target.value })}
              />
            </label>
          </div>
          <label>
            Spoken script
            <Textarea
              className="mt-1 min-h-20 font-normal"
              maxLength={400}
              value={settings.Script ?? ""}
              placeholder="Write the exact words, or leave blank for no dialogue."
              onChange={(e) => update({ Script: e.target.value })}
            />
          </label>
          <p className="text-xs font-normal text-muted-foreground">
            Aim for about {draft.seconds * 2} words in {draft.seconds} seconds.
            Write in the language you want spoken.
          </p>
        </>
      ) : (
        <p className="text-xs font-normal text-muted-foreground">
          Turn on synchronized audio to include a voice and script.
        </p>
      )}
    </fieldset>
  );
}

// Compare the files submitted for this run even if the draft changes during rendering.
export function ProductComparison({ files }: { files: References }) {
  const [index, setIndex] = useState(0);
  const photos = productRoles.flatMap((role) => {
    const file = files[role];
    return file ? [{ role, file }] : [];
  });
  const current = photos[index];
  if (!current) return null;
  return (
    <section
      aria-label="Submitted product photos"
      className="grid min-w-0 gap-3"
    >
      <div className="media-well h-[26dvh] lg:h-[38dvh]">
        <FilePreview file={current.file} large />
      </div>
      {photos.length > 1 && (
        <div className="flex gap-2">
          {photos.map(({ role, file }, i) => (
            <Button
              key={role}
              variant="ghost"
              aria-label={"Show " + role}
              aria-pressed={i === index}
              className="size-12 overflow-hidden p-0 aria-pressed:ring-2 aria-pressed:ring-primary-ink"
              onClick={() => setIndex(i)}
            >
              <span aria-hidden="true" className="size-full">
                <FilePreview file={file} />
              </span>
            </Button>
          ))}
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        Check the label, colors and packaging against the original before
        publishing.
      </p>
    </section>
  );
}
