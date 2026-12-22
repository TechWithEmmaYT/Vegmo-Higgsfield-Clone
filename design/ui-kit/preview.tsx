/* Standalone design review. The export embeds each image in the offline document. */
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Sun,
  Moon,
  Diamond,
  Check,
  AlertCircle,
  Clapperboard,
  ScanLine,
  Volume2,
  Aperture,
  Download,
  Bookmark,
  Copy,
  X,
  ImagePlus,
  RotateCcw,
  Video,
  Film,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { quote, newDraft, models, type Draft } from "@/lib/vegmo";

const palette = [
  ["Canvas", "background"],
  ["Panel", "card"],
  ["Control", "secondary"],
  ["Hover", "accent"],
  ["Outline", "border"],
  ["Secondary text", "muted-foreground"],
  ["Text", "foreground"],
  ["Action", "primary"],
];
const statuses = [
  ["Ready", "success"],
  ["Rendering", "info"],
  ["Queued", "warning"],
  ["Failed", "destructive"],
];
const scales = [
  ["Display", "48 / 50", "display", "Cinema Studio"],
  ["Heading", "24 / 30", "heading", "My Creations"],
  ["Title", "18 / 24", "title", "Camera movement"],
  ["Body", "14 / 21", "body", "Describe the scene and the camera angle."],
  ["Label", "13 / 18", "label", "First frame"],
  ["Metadata", "12 / 16", "meta", "8s  ·  16:9  ·  720p"],
];
const sections = [
  ["foundations", "Foundations"],
  ["components", "Components"],
  ["patterns", "Studio patterns"],
];
function Mark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 36 36" className="mark">
      <path
        d="M4 8h7l6.1 12.8-3.7 7.1L4 8Zm10 0h6l2.1 4.2L19 18.3 14 8Zm11.5 0H32L22 28h-6.6L25.5 8Z"
        fill="currentColor"
      />
    </svg>
  );
}
function Wordmark() {
  return (
    <span className="word">
      <Mark />
      Vegmo
    </span>
  );
}
function Example({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="spec">
      <h3>{title}</h3>
      {children}
    </Card>
  );
}
function Status({ index }: { index: number }) {
  const [text, token] = statuses[index];
  return (
    <Badge className="state" style={{ color: "var(--" + token + ")" }}>
      <span />
      {text}
    </Badge>
  );
}
function QuoteDemo() {
  const [draft, setDraft] = useState<Draft>(newDraft);
  const [message, setMessage] = useState("");
  const { resolved, blocked, cost, reason } = quote("create-video", draft);
  function edit(changes: Partial<Draft>) {
    setMessage("");
    setDraft({ ...draft, ...changes });
  }
  return (
    <Example title="Model & price">
      <label>
        Model
        <select
          aria-label="Model"
          value={draft.model}
          onChange={(e) => edit({ model: e.target.value as Draft["model"] })}
        >
          {models.map((m) => (
            <option key={m} value={m} disabled={m === models[1] && !!reason}>
              {m === "Auto"
                ? "Auto · " +
                  quote("create-video", { ...draft, model: "Auto" }).resolved
                : m}
            </option>
          ))}
        </select>
      </label>
      <div className="selectors">
        <label>
          Duration
          <select
            aria-label="Duration"
            value={draft.seconds}
            onChange={(e) => edit({ seconds: Number(e.target.value) })}
          >
            {[4, 6, 8, 10].map((d) => (
              <option value={d} key={d}>
                {d}s
              </option>
            ))}
          </select>
        </label>
        <label>
          Ratio
          <select
            value={draft.ratio}
            onChange={(e) => edit({ ratio: e.target.value })}
          >
            {["16:9", "9:16", "1:1"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Quality
          <select
            value={draft.quality}
            onChange={(e) => edit({ quality: e.target.value })}
          >
            {["720p", "1080p"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      </div>
      <Button
        variant="generate"
        disabled={blocked}
        onClick={() => setMessage("Preview only. No credits spent.")}
      >
        Generate{" "}
        {!blocked && (
          <>
            <Diamond size={16} fill="currentColor" />
            {cost} credits
          </>
        )}
      </Button>
      <p role="status" className={blocked ? "text-destructive" : ""}>
        {blocked ? reason : message || resolved + " · One clip"}
      </p>
    </Example>
  );
}
function Kit() {
  const [dark, setDark] = useState(true);
  const [active, setActive] = useState("foundations");
  const [copied, setCopied] = useState("");
  const [saved, setSaved] = useState(false);
  const [upload, setUpload] = useState(false);
  const [prompt, setPrompt] = useState(
    "Dolly toward the astronaut as the sun catches her visor.",
  );
  const [sample, setSample] = useState("Camera");
  function valueOf(key: string) {
    return getComputedStyle(document.documentElement)
      .getPropertyValue("--" + key)
      .trim();
  }
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", dark);
    for (const button of document.querySelectorAll<HTMLButtonElement>(
      "button[data-token]",
    )) {
      button.title = valueOf(button.dataset.token!);
    }
  }, [dark]);
  useEffect(() => {
    const scroll = () =>
      setActive(
        sections
          .filter(
            ([id]) =>
              document.getElementById(id)!.getBoundingClientRect().top < 155,
          )
          .at(-1)?.[0] || "foundations",
      );
    scroll();
    window.addEventListener("scroll", scroll);
    return () => window.removeEventListener("scroll", scroll);
  }, []);
  useEffect(() => {
    if (copied) {
      const id = setTimeout(() => setCopied(""), 2200);
      return () => clearTimeout(id);
    }
  }, [copied]);
  async function copy(key: string) {
    const value = valueOf(key);
    try {
      await navigator.clipboard.writeText(value);
      setCopied("Copied --" + key);
    } catch {
      setCopied(value);
    }
  }
  return (
    <>
      <header className="mast">
        <div className="frame">
          <h1>
            <Wordmark />
            <i />
            UI Kit
          </h1>
          <nav>
            {sections.map(([id, title]) => (
              <a
                key={id}
                aria-current={active === id ? "location" : undefined}
                href={"#" + id}
              >
                {title}
              </a>
            ))}
          </nav>
          <div className="mode" role="group" aria-label="Appearance">
            <button aria-pressed={!dark} onClick={() => setDark(false)}>
              <Sun />
              Light
            </button>
            <button aria-pressed={dark} onClick={() => setDark(true)}>
              <Moon />
              Dark
            </button>
          </div>
        </div>
      </header>
      <main className="frame">
        <section id="foundations">
          <div className="brand-board">
            <div className="cover">
              <img alt="" src="orbit.webp" />
              <Wordmark />
              <span className="stamp">AI VIDEO STUDIO</span>
            </div>
            <div className="tiles">
              <div className="on-lime">
                <Mark />
              </div>
              <div className="on-black">
                <Mark />
              </div>
              <div className="on-white">
                <Mark />
              </div>
              <div className="gridmark">
                <Mark />
              </div>
            </div>
          </div>
          <div className="section-title">
            <h2>Color system</h2>
            <span>
              <Copy />
              Select a swatch to copy OKLCH
            </span>
          </div>
          <div className="palette">
            {palette.map(([name, key]) => (
              <button key={key} data-token={key} onClick={() => copy(key)}>
                <i style={{ background: "var(--" + key + ")" }} />
                <strong>{name}</strong>
                <code>--{key}</code>
              </button>
            ))}
          </div>
          <div className="meaning">
            {statuses.map(([label, key]) => (
              <button key={key} onClick={() => copy(key)} data-token={key}>
                <i style={{ background: "var(--" + key + ")" }} />
                <span>{label}</span>
                <code>--{key}</code>
              </button>
            ))}
          </div>
          <div className="found-grid">
            <div>
              <div className="section-title">
                <h2>Typography</h2>
                <span>Inter Variable</span>
              </div>
              <Card className="type-strip">
                {scales.map(([key, scale, token, title]) => (
                  <div key={key}>
                    <div>
                      {key}
                      <code>{scale}</code>
                    </div>
                    <span style={{ font: "var(--type-" + token + ")" }}>
                      {title}
                    </span>
                  </div>
                ))}
              </Card>
            </div>
            <div>
              <div className="section-title">
                <h2>Geometry</h2>
                <span>4px grid</span>
              </div>
              <Card className="geometry">
                <h3>Spacing</h3>
                <div className="measure">
                  {[4, 8, 12, 16, 20, 24, 32, 48].map((n) => (
                    <span key={n}>
                      <i style={{ height: n }} />
                      {n}
                    </span>
                  ))}
                </div>
                <h3>Corner radius</h3>
                <div className="radii">
                  {[10, 14, 18, 24].map((r, i) => (
                    <span key={r}>
                      <i style={{ borderRadius: r }} />
                      {["Control", "Media", "Panel", "Dialog"][i]}
                      <code>{r}px</code>
                    </span>
                  ))}
                </div>
                <h3>Icons · Lucide</h3>
                <div className="icons">
                  {[
                    Video,
                    Clapperboard,
                    Aperture,
                    ScanLine,
                    ImagePlus,
                    Volume2,
                    Download,
                    Bookmark,
                    Diamond,
                  ].map((Icon, i) => (
                    <Icon key={i} size={20} strokeWidth={1.75} />
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </section>
        <section id="components">
          <div className="section-title">
            <h2>Components</h2>
            <span>12 shadcn/ui primitives</span>
          </div>
          <div className="matrix">
            <Example title="Buttons">
              <div className="line">
                <Button onClick={() => setCopied("Primary action preview")}>
                  Create video
                </Button>
                <Button variant="secondary" onClick={() => setSaved(!saved)}>
                  {saved ? <Check /> : <Bookmark />}
                  {saved ? "Saved" : "Save"}
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label="Reset example"
                  onClick={() => setSaved(false)}
                >
                  <RotateCcw />
                </Button>
              </div>
              <Button
                variant="generate"
                onClick={() => setCopied("Preview only. No credits spent.")}
              >
                Generate <Diamond fill="currentColor" /> 96 credits
              </Button>
              <Button disabled>Generating…</Button>
            </Example>
            <Example title="Input & textarea">
              <label>
                Project name
                <Input placeholder="Untitled clip" />
              </label>
              <label>
                Prompt
                <Textarea
                  rows={3}
                  maxLength={320}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                />
              </label>
            </Example>
            <Example title="Tabs, checkbox & switch">
              <Tabs defaultValue="first">
                <TabsList>
                  <TabsTrigger value="first">First frame</TabsTrigger>
                  <TabsTrigger value="last">Last frame</TabsTrigger>
                </TabsList>
                <TabsContent value="first">Set the opening shot.</TabsContent>
                <TabsContent value="last">
                  Choose the final composition.
                </TabsContent>
              </Tabs>
              <label className="line">
                <Checkbox defaultChecked />
                Save references
              </label>
              <label className="line">
                <Switch defaultChecked />
                Generate audio
              </label>
            </Example>
            <Example title="Card, avatar & badges">
              <div className="media-well">
                <img alt="A surfer in a turquoise wave" src="surf.webp" />
              </div>
              <div className="line">
                <Avatar>
                  <AvatarFallback>VM</AvatarFallback>
                </Avatar>
                <strong>Inside the Wave</strong>
                <Status index={0} />
              </div>
            </Example>
            <Example title="Progress & alert">
              <div className="line">
                <Status index={1} />
                <Status index={2} />
                <Status index={3} />
              </div>
              <p>Uploading reference · 64%</p>
              <Progress aria-label="Example upload" value={64} />
              <Alert variant="destructive">
                <AlertCircle />
                <AlertTitle>Render failed</AlertTitle>
                <AlertDescription>
                  96 credits returned. Your draft is safe.
                </AlertDescription>
              </Alert>
            </Example>
            <Example title="Table">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Generation</TableHead>
                    <TableHead className="text-right">Credits</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[
                    ["Veo 3.1 Fast", 96],
                    ["Seedance 2.5", 192],
                    ["Motion Transfer", 240],
                  ].map(([name, cost]) => (
                    <TableRow key={name}>
                      <TableCell>{name}</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {cost}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <p>One 8-second clip at 720p</p>
            </Example>
          </div>
        </section>
        <section id="patterns">
          <div className="section-title">
            <h2>Studio patterns</h2>
            <span>Interactive samples</span>
          </div>
          <div className="matrix">
            <QuoteDemo />
            <Example title="Reference well">
              <button className="drop" onClick={() => setUpload(!upload)}>
                {upload ? (
                  <>
                    <img alt="Samurai at sunset" src="ronin.webp" />
                    <span>
                      <X />
                      Remove still
                    </span>
                  </>
                ) : (
                  <>
                    <ImagePlus size={28} />
                    Add example still
                  </>
                )}
              </button>
              <p>
                {upload
                  ? "First frame · Example attached"
                  : "First frame · Optional"}
              </p>
            </Example>
            <Example title="Camera selector">
              <div className="camera">
                {[
                  ["Camera", "ARRI Alexa", Clapperboard],
                  ["Lens", "Anamorphic", Aperture],
                  ["Focal length", "35mm", Film],
                  ["Aperture", "f/2.8", ScanLine],
                ].map(([n, v, I]) => {
                  const Icon = I as typeof Video;
                  return (
                    <button
                      key={String(n)}
                      aria-pressed={sample === n}
                      onClick={() => setSample(String(n))}
                    >
                      <Icon />
                      <span>{String(n)}</span>
                      <strong>{String(v)}</strong>
                      {sample === n ? <Check /> : <ChevronRight />}
                    </button>
                  );
                })}
              </div>
            </Example>
          </div>
        </section>
        <footer>
          <Wordmark />
          <span>Design reference · No renders or charges</span>
        </footer>
      </main>
      <output role="status" className="toast" hidden={!copied}>
        {copied}
      </output>
    </>
  );
}
createRoot(document.getElementById("kit")!).render(<Kit />);
