import Image from "next/image";
import {
  type LucideIcon,
  Clock3,
  RectangleHorizontal,
  Layers,
  AudioLines,
} from "lucide-react";
import { models, selectVideoModel, type ModelChoice } from "@/lib/video/models";
import { adTemplates } from "@/lib/video/ads";
import { art, studios } from "@/lib/vegmo";
import type { Editor } from "@/lib/references";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "../ui/switch";

type SettingSelectProps = {
  label: string;
  value: string;
  options: readonly string[];
  onChange: (value: string) => void;
  icon?: LucideIcon;
};

export function SettingSelect({
  label,
  value,
  options,
  onChange,
  icon: Icon,
}: SettingSelectProps) {
  return (
    <div className="grid min-w-0 gap-1.5">
      {!Icon && <span className="text-xs text-muted-foreground">{label}</span>}
      <Select
        value={value}
        onValueChange={(next) => {
          if (next) onChange(next);
        }}
      >
        <SelectTrigger
          aria-label={label}
          title={label}
          className={
            Icon
              ? "w-full justify-center gap-1 rounded-lg bg-transparent px-1 text-[13px] hover:bg-accent data-[size=default]:h-10"
              : "w-full rounded-lg border-border bg-secondary text-foreground data-[size=default]:h-10"
          }
        >
          {Icon && <Icon className="size-3.5 text-muted-foreground" />}
          <SelectValue className={Icon ? "flex-none" : undefined} />
        </SelectTrigger>
        <SelectContent align="start" alignItemWithTrigger={false}>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {option}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function ModelPicker({
  draft,
  studio,
  edit,
  last,
}: { last: boolean } & Editor) {
  const { resolved, reason } = selectVideoModel(draft, last, studio);
  const descriptions: Record<ModelChoice, string> = {
    Auto: "Select a compatible model for your settings",
    "Veo 3.1 Fast": reason || "Everyday video",
    "Seedance 2.5": "Cinematic and reference video",
  };
  const image =
    studio === "ads-studio"
      ? draft.template && adTemplates[draft.template]?.image
      : studio === "create-video" && resolved === "Veo 3.1 Fast"
        ? "bloom"
        : studios[studio].art;
  return (
    <div className="overflow-hidden rounded-xl bg-secondary">
      {image && studio !== "motion-transfer" && (
        <div
          className={
            "relative isolate flex items-end bg-media p-3 text-on-media " +
            (studio === "ads-studio" ? "aspect-[1.85]" : "h-20 md:h-28")
          }
        >
          <Image
            src={art(image)}
            loading="eager"
            fill
            unoptimized
            alt=""
            className={
              image === "creator-woman"
                ? "-z-20 object-cover object-[50%_12%]"
                : "-z-20 object-cover"
            }
          />
          <div className="absolute inset-0 -z-10 bg-linear-to-t from-black/85 via-black/10 to-transparent" />
          <span className="text-xl font-bold tracking-tight">{resolved}</span>
        </div>
      )}
      <Select<ModelChoice>
        value={draft.model}
        onValueChange={(model) => {
          if (model) edit({ model });
        }}
      >
        <SelectTrigger
          aria-label="Model"
          className="w-full rounded-none bg-transparent text-[13px] data-[size=default]:h-12"
        >
          <Layers />
          <span className="mr-auto text-muted-foreground">Model</span>
          <SelectValue className="flex-none">
            {draft.model === "Auto" ? "Auto · " + resolved : draft.model}
          </SelectValue>
        </SelectTrigger>
        <SelectContent align="start" alignItemWithTrigger={false}>
          {models.map((model) => (
            <SelectItem
              key={model}
              value={model}
              disabled={model === "Veo 3.1 Fast" && !!reason}
            >
              <span className="grid gap-0.5 whitespace-normal">
                <span className="font-medium">{model}</span>
                <span className="text-xs text-muted-foreground">
                  {descriptions[model]}
                </span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export function OutputSettings({
  draft,
  edit,
  sourceSeconds,
}: Editor & { sourceSeconds?: number }) {
  const swap = draft.motionMode === "character-swap";
  const timing = [
    {
      label: "Duration",
      icon: Clock3,
      value: draft.seconds + "s",
      options: ["4s", "6s", "8s", "10s"],
      onChange: (value: string) => edit({ seconds: parseInt(value) }),
    },
    {
      label: "Aspect ratio",
      icon: RectangleHorizontal,
      value: draft.ratio,
      options: ["16:9", "9:16", "1:1"],
      onChange: (ratio: string) => edit({ ratio }),
    },
  ];
  const resolution = {
    label: "Resolution",
    icon: Layers,
    value: draft.quality,
    options: ["720p", "1080p"],
    onChange: (quality: string) => edit({ quality }),
  };
  return (
    <div className="rounded-xl bg-secondary p-1">
      <div className="grid grid-cols-3">
        {swap && (
          <span className="col-span-2 flex items-center gap-2 px-2 text-xs text-muted-foreground">
            <Clock3 className="size-3.5 shrink-0" />
            {sourceSeconds
              ? `${Number(sourceSeconds.toFixed(2))}s · Original ratio`
              : "Timing and ratio from video"}
          </span>
        )}
        {!swap &&
          timing.map((control) => (
            <SettingSelect key={control.label} {...control} />
          ))}
        <SettingSelect {...resolution} />
      </div>
      <label className="flex items-center gap-2 border-t border-foreground/10 px-2 py-2.5 text-[13px] font-medium">
        <AudioLines size={16} />
        Synchronized audio
        <Switch
          aria-label="Synchronized audio"
          className="ml-auto"
          checked={draft.audio}
          onCheckedChange={(audio) => edit({ audio })}
        />
      </label>
    </div>
  );
}
