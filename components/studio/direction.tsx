import Image from "next/image";
import { Check } from "lucide-react";
import { art } from "@/lib/vegmo";
import { AdTemplates, CreatorFields } from "./ads";
import { adStyles, adCategory } from "@/lib/video/ads";
import { shotSchema } from "@/lib/video/input";
import { SettingSelect } from "./output-settings";
import { Input } from "../ui/input";
import type { Editor } from "@/lib/references";

const { Camera, Lens, ...shotControls } = shotSchema.shape;
const equipmentOptions = { Camera, Lens };

const presets = [
  {
    name: "Golden hour",
    art: "ronin",
    settings: {
      Lighting: "Golden hour",
      Movement: "Dolly",
      "Film look": "Cinematic",
    },
  },
  {
    name: "Neon chase",
    art: "race",
    settings: {
      Lighting: "Neon",
      Movement: "Tracking",
      "Film look": "Commercial",
    },
  },
  {
    name: "Wildlife",
    art: "wolf",
    settings: {
      Lighting: "Dramatic",
      Movement: "Handheld",
      "Film look": "Documentary",
    },
  },
];
const equipment = {
  Camera: ["alexa", "red", "venice"],
  Lens: ["race", "bloom", "train"],
};

function PictureChoice({
  id,
  label,
  selected,
  choose,
  compact = false,
}: {
  compact?: boolean;
  id: string;
  label: string;
  selected: boolean;
  choose: () => void;
}) {
  return (
    <button
      aria-pressed={selected}
      onClick={choose}
      className="group relative overflow-hidden rounded-xl border bg-secondary text-left hover:border-muted-foreground aria-pressed:border-primary-ink"
    >
      <Image
        src={art(id)}
        loading="eager"
        alt=""
        width={420}
        height={235}
        unoptimized
        className={
          compact
            ? "aspect-[2.8] max-h-28 w-full object-cover"
            : "aspect-video w-full object-cover"
        }
      />
      {selected && (
        <Check
          size={20}
          className="absolute top-2 right-2 rounded-full bg-primary p-1 text-primary-foreground"
        />
      )}
      <span className="block px-2.5 py-2.5 text-xs font-medium sm:text-sm">
        {label}
      </span>
    </button>
  );
}

export function Direction({ studio, draft, edit }: Editor) {
  const { settings } = draft;
  if (studio === "ads-studio") return <AdTemplates draft={draft} edit={edit} />;
  const update = (values: Record<string, string>) =>
    edit({ settings: { ...settings, ...values } });
  return (
    <section className="grid gap-4">
      <h2 className="text-xl font-semibold tracking-tight">Shot presets</h2>
      <div className="grid grid-cols-3 gap-2">
        {presets.map((preset) => (
          <PictureChoice
            compact
            key={preset.name}
            id={preset.art}
            label={preset.name}
            selected={Object.entries(preset.settings).every(
              ([k, v]) => settings[k] === v,
            )}
            choose={() => update(preset.settings)}
          />
        ))}
      </div>
      {(["Camera", "Lens"] as const).map((key) => (
        <div key={key}>
          <h3 className="mb-2 font-semibold">{key}</h3>
          <div className="grid grid-cols-3 gap-2">
            {equipmentOptions[key].options.map((choice, i) => (
              <PictureChoice
                compact
                key={choice}
                id={equipment[key][i]}
                label={choice}
                selected={settings[key] === choice}
                choose={() => update({ [key]: choice })}
              />
            ))}
          </div>
        </div>
      ))}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
        {Object.entries(shotControls).map(([label, field]) => (
          <SettingSelect
            key={label}
            label={label}
            value={settings[label]}
            options={field.options}
            onChange={(value) => update({ [label]: value })}
          />
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Camera and lens choices guide the look of your shot.
      </p>
    </section>
  );
}

export function ProductFields({ draft, edit }: Editor) {
  return (
    <div className="grid gap-3 text-[13px] font-medium">
      <label>
        Product description
        <Input
          className="mt-1"
          placeholder="Amber perfume in a glass bottle"
          maxLength={500}
          value={draft.product}
          onChange={(e) => edit({ product: e.target.value })}
        />
      </label>
      <label>
        Audience
        <Input
          className="mt-1"
          placeholder="Who is this ad for?"
          maxLength={200}
          value={draft.audience}
          onChange={(e) => edit({ audience: e.target.value })}
        />
      </label>
      <SettingSelect
        label="Style"
        value={draft.settings.Style || "Editorial"}
        options={adStyles}
        onChange={(Style) => edit({ settings: { ...draft.settings, Style } })}
      />
      {adCategory(draft) === "creator" && (
        <CreatorFields draft={draft} edit={edit} />
      )}
    </div>
  );
}
