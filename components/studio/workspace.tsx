"use client";
import { useState, useTransition } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { routes } from "@/lib/routes";
import { useSearchParams } from "next/navigation";
import { Diamond, Download, SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogTitle,
} from "@/components/ui/dialog";
import { useSession } from "@/components/app-shell";
import { VegmoLoader } from "@/components/vegmo-loader";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useDraft } from "@/hooks/use-draft";
import {
  studios,
  quote,
  examples,
  type Studio,
  type Example,
} from "@/lib/vegmo";
import {
  roles,
  referenceLabel,
  validate,
  type Role,
  type References,
} from "@/lib/references";
import { useVideoRun } from "@/hooks/use-video-run";
import {
  createVideoMutation,
  getVideosQuery,
  VideoApiError,
  videoMediaUrl,
} from "@/lib/api";
import { Spinner } from "@/components/ui/spinner";
import { ProductComparison } from "./ads";
import { MotionModePicker, ReferenceInputs } from "./attachments";
import { ModelPicker, OutputSettings } from "./output-settings";
import { ProductFields } from "./direction";
import { Stage } from "./stage";

export function Workspace({ studio }: { studio: Studio }) {
  const { account } = useSession();
  const params = useSearchParams();
  const example = examples.find(
    (e) => e.studio === studio && e.id === params.get("example"),
  );
  const copy = params.get("copy")?.match(/^[a-f0-9-]{36}$/i)?.[0];
  return (
    <Composer
      key={[account?.id, studio, copy || example?.id].join(":")}
      studio={studio}
      example={example}
      copy={copy}
    />
  );
}

function Composer({
  studio,
  example,
  copy,
}: {
  studio: Studio;
  example?: Example;
  copy?: string;
}) {
  const { account, signIn } = useSession();
  const { draft, edit, files, attach, sourceSeconds, ready, warning, save } =
    useDraft(studio, example, copy, account?.id);
  const editor = { studio, draft, edit };
  const missing = useSearchParams()
    .get("missing")
    ?.split(", ")
    .filter(
      (role) =>
        (roles[studio] as readonly string[]).includes(role) &&
        !files[role as Role],
    )
    .map((role) => referenceLabel(role as Role, draft.motionMode))
    .join(", ");
  const [previewOpen, setPreviewOpen] = useState(false);
  const mobile = useMediaQuery("(max-width: 767px)");
  const client = useQueryClient();
  const createVideo = useMutation({
    mutationFn: createVideoMutation,
    retry: false,
    gcTime: 0,
    onSuccess: (handle, submitted) => {
      if (
        submitted.draft.motionMode === "character-swap" &&
        submitted.files === files
      )
        edit({ lastSwapId: handle.id });
      void client.invalidateQueries({ queryKey: ["videos", account?.id] });
    },
    onSettled: () => {
      void client.invalidateQueries({ queryKey: ["account"] });
    },
    onError: (error) => {
      if (error instanceof VideoApiError && error.status === 401) signIn();
    },
  });
  const render = useVideoRun(createVideo.data, () => {
    void client.invalidateQueries({ queryKey: ["videos", account?.id] });
    if (mobile) setPreviewOpen(true);
  });
  const [attempted, setAttempted] = useState(false);

  const [isSaving, startSaving] = useTransition();
  const last = !!files["Last frame"];
  const ads = studio === "ads-studio";
  const motion = studio === "motion-transfer";
  const swap = motion && draft.motionMode === "character-swap";
  const invalidSource =
    swap && !!files["Movement video"] && (!sourceSeconds || sourceSeconds < 4);
  const output =
    swap && sourceSeconds
      ? { ...draft, seconds: sourceSeconds, ratio: "adaptive" }
      : draft;
  const { cost, rate, blocked, reason } = quote(studio, output, last);
  const price =
    swap && !sourceSeconds ? rate + " credits/s" : cost + " credits";
  const balance = account?.creditBalance ?? 0;
  const shortfall = Math.max(0, cost - balance);
  const canAfford =
    !!account?.subscription?.active && shortfall === 0 && balance > 0;
  const camera = studio === "cinema-studio";
  const title = studios[studio].title;
  const secondary = render.ready
    ? "View generated video"
    : camera
      ? "Camera settings"
      : ads
        ? "Ad templates"
        : "Preview & examples";
  const label = ads
    ? "Creative direction"
    : motion
      ? "Instructions (optional)"
      : camera
        ? "Scene description"
        : "Prompt";
  const validation = validate(studio, draft, files);
  function generate() {
    setAttempted(true);
    if (!canAfford || blocked || invalidSource || validation || !account)
      return;
    startSaving(async () => {
      if (!(await save())) return;
      createVideo.mutate({
        requestId: crypto.randomUUID(),
        studio,
        draft: output,
        files,
      });
    });
  }
  const submitting = isSaving || createVideo.isPending || render.pending;
  const swapId = draft.lastSwapId;
  const attempt = createVideo.variables;
  const currentAttempt =
    !motion ||
    !attempt ||
    (attempt.files === files &&
      (attempt.draft.motionMode ?? "motion-transfer") ===
        (draft.motionMode ?? "motion-transfer"));
  const showSwapFailure =
    swap &&
    swapId !== null &&
    !!account &&
    ready &&
    !submitting &&
    !render.ready &&
    !!files["Subject photo"] &&
    !!files["Movement video"] &&
    (createVideo.isIdle || (currentAttempt && !!render.error));
  // Realtime metadata is immutable for finished runs. Prefer a corrected
  // stored reason for the exact run, or the last matching swap after reload.
  const { data: lastSwap } = useQuery({
    queryKey: ["videos", account?.id],
    queryFn: getVideosQuery,
    enabled: showSwapFailure,
    retry: false,
    select: (videos) =>
      videos.find((video) =>
        swapId
          ? video.id === swapId
          : video.settings.motionMode === "character-swap",
      ),
  });
  const previousFailure =
    showSwapFailure &&
    lastSwap?.status === "failed" &&
    lastSwap.settings.motionMode === "character-swap" &&
    (swapId ||
      (!copy &&
        lastSwap.settings.prompt === draft.prompt.trim() &&
        lastSwap.settings.quality === draft.quality &&
        lastSwap.settings.audio === draft.audio))
      ? lastSwap
      : undefined;
  const renderError =
    previousFailure?.errorMessage || (currentAttempt ? render.error : null);
  function dismissFailure() {
    if (swap) edit({ lastSwapId: null });
    createVideo.reset();
  }
  const error = invalidSource
    ? "Character Swap needs a 4–10 second video. Choose a longer clip or use Motion Transfer."
    : currentAttempt && createVideo.error
      ? createVideo.error.message
      : renderError;

  if (!ready) return <VegmoLoader />;
  const preview =
    render.ready && createVideo.data ? (
      <VideoResult
        key={createVideo.data.id}
        id={createVideo.data.id}
        products={ads ? createVideo.variables?.files : undefined}
        onEdit={studio !== "create-video" ? createVideo.reset : undefined}
      />
    ) : (
      <Stage {...editor} files={files} />
    );
  return (
    <main className="grid h-[calc(100dvh-4rem)] grid-rows-[minmax(0,1fr)] gap-3 p-2 md:grid-cols-[minmax(336px,27%)_minmax(0,1fr)] md:p-4">
      <section className="studio-panel flex min-h-0 flex-col">
        <div className="flex flex-col gap-4 overflow-y-auto [&>*]:shrink-0 p-4 [scrollbar-width:thin]">
          <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
          <ModelPicker {...editor} last={last} />
          {motion && <MotionModePicker draft={draft} edit={edit} />}
          {!camera && (
            <ReferenceInputs
              studio={studio}
              files={files}
              attach={attach}
              motionMode={draft.motionMode}
            />
          )}
          {mobile && (
            <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
              <DialogTrigger
                render={<Button variant="secondary" className="w-full" />}
              >
                <SlidersHorizontal />
                {secondary}
              </DialogTrigger>
              <DialogContent className="top-auto bottom-0 max-h-[90dvh] max-w-full translate-y-0 overflow-y-auto rounded-b-none p-4">
                <DialogTitle className={ads ? "sr-only" : undefined}>
                  {secondary}
                </DialogTitle>
                {preview}
              </DialogContent>
            </Dialog>
          )}
          {ads && <ProductFields {...editor} />}
          <label className="text-[13px] font-semibold">
            {label}
            <Textarea
              className="mt-2 min-h-28 resize-none border-border bg-secondary p-3 text-sm font-normal dark:bg-secondary"
              maxLength={2000}
              value={draft.prompt}
              onChange={(e) => edit({ prompt: e.target.value })}
              placeholder={
                swap
                  ? "Describe who to replace or what to keep…"
                  : motion
                    ? "Describe how to follow the movement…"
                    : ads
                      ? "Optional. Leave blank for Gemini to plan the shot."
                      : "Describe your scene, action and camera movement…"
              }
            />
          </label>
          <OutputSettings {...editor} sourceSeconds={sourceSeconds} />
          {Object.keys(files).length > 0 && (
            <p className="text-xs text-muted-foreground">
              Only use media you have the rights to and permission from everyone
              shown.
            </p>
          )}
        </div>
        <div className="mt-auto grid gap-2 border-t p-4 pb-5">
          {(createVideo.isPending || render.pending) && (
            <p role="status" className="text-xs text-muted-foreground">
              {createVideo.isPending
                ? motion
                  ? "Uploading references…"
                  : "Submitting video…"
                : `${render.label}. You can leave this page and check My Creations.`}
            </p>
          )}
          {missing && (
            <p className="text-xs text-warning">
              Check missing references before generating · {missing}
            </p>
          )}
          {warning && (
            <p className="text-xs text-warning" role="alert">
              {warning}
            </p>
          )}
          {(blocked || error || (attempted && validation)) && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs leading-relaxed text-destructive"
            >
              <div className="flex-1">
                {!blocked &&
                  !invalidSource &&
                  renderError &&
                  previousFailure && (
                    <strong className="block">
                      Last Character Swap failed
                    </strong>
                  )}
                {blocked
                  ? reason + ". Choose Auto or change your settings."
                  : error || validation}
              </div>
              {!blocked && !invalidSource && renderError && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Dismiss render error"
                  onClick={dismissFailure}
                >
                  <X />
                </Button>
              )}
            </div>
          )}
          {!canAfford && !submitting && (
            <div
              id="credit-notice"
              className="flex items-center justify-between gap-2 px-1 text-xs text-muted-foreground"
            >
              {!account ? (
                <>
                  <span>A subscription is required.</span>
                  <button
                    type="button"
                    className="shrink-0 font-medium text-primary-ink hover:underline"
                    onClick={() =>
                      startSaving(async () => {
                        if (await save()) signIn();
                      })
                    }
                  >
                    Sign in to continue
                  </button>
                </>
              ) : account.awaitingCredits ? (
                <span role="status">Waiting for payment confirmation…</span>
              ) : (
                <>
                  <span>
                    {!account.subscription?.active
                      ? "An active subscription is required."
                      : balance === 0
                        ? "No credits left this month."
                        : "You need " +
                          shortfall +
                          (shortfall === 1
                            ? " more credit."
                            : " more credits.")}
                  </span>
                  <Link
                    className="shrink-0 font-medium text-primary-ink hover:underline"
                    href={routes.pricing}
                  >
                    View plans
                  </Link>
                </>
              )}
            </div>
          )}
          <Button
            variant="generate"
            aria-describedby={
              !canAfford && !submitting ? "credit-notice" : undefined
            }
            disabled={!canAfford || blocked || invalidSource || submitting}
            onClick={generate}
            aria-busy={submitting}
            aria-live="polite"
          >
            {submitting && <Spinner />} Generate{" "}
            <Diamond fill="currentColor" className="ml-1 size-4" />
            {blocked || invalidSource ? "—" : price}
          </Button>
        </div>
      </section>
      {!mobile && (
        <section
          className="overflow-auto rounded-[18px] border bg-card/30 p-5 [scrollbar-width:thin] xl:p-9"
          aria-label="Studio preview"
        >
          {preview}
        </section>
      )}
    </main>
  );
}

function VideoResult({
  id,
  products,
  onEdit,
}: {
  id: string;
  products?: References;
  onEdit?: () => void;
}) {
  const [comparing, setComparing] = useState(false);
  return (
    <div className="flex min-h-full flex-col justify-center gap-4">
      <div
        className={
          comparing ? "grid items-center gap-4 lg:grid-cols-2" : undefined
        }
      >
        <video
          src={videoMediaUrl(id)}
          controls
          playsInline
          preload="metadata"
          aria-label="Generated video"
          className={
            comparing
              ? "media-well h-[30dvh] w-full object-contain lg:h-[48dvh]"
              : "media-well max-h-[60dvh] w-full object-contain"
          }
        />
        {comparing && products && <ProductComparison files={products} />}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {products && (
          <Button
            variant="outline"
            aria-pressed={comparing}
            onClick={() => setComparing(!comparing)}
          >
            {comparing ? "Hide photos" : "Compare product"}
          </Button>
        )}
        {onEdit && (
          <Button variant="secondary" onClick={onEdit}>
            Edit shot
          </Button>
        )}
        <p className="text-sm text-muted-foreground" role="status">
          Saved to My Creations
        </p>
        <Button
          nativeButton={false}
          render={<a href={videoMediaUrl(id, true)} download="vegmo.mp4" />}
        >
          <Download />
          Download MP4
        </Button>
      </div>
    </div>
  );
}
