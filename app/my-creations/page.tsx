"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Spinner } from "@/components/ui/spinner";
import { useRouter } from "next/navigation";
import { set } from "idb-keyval";
import { draftKey } from "@/lib/draft-key";
import { Film, Trash2, Download } from "lucide-react";
import { useSession } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTitle,
  DialogDescription,
  DialogContent,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Shortcuts } from "@/components/explore/shortcuts";
import { PreviewVideo } from "@/components/preview-video";
import { VegmoLoader } from "@/components/vegmo-loader";
import { deleteVideoMutation, getVideosQuery, videoMediaUrl } from "@/lib/api";
import { routes } from "@/lib/routes";
import { newDraft, studios } from "@/lib/vegmo";
import { useVideoRun } from "@/hooks/use-video-run";
import type { Creation as Video } from "@/types/video";

export default function MyCreations() {
  return (
    <main className="mx-auto w-full max-w-[1480px] px-5 py-8 sm:px-8">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">
        My Creations
      </h1>
      <Library />
    </main>
  );
}

function Library() {
  const { account, signIn } = useSession();
  if (!account)
    return (
      <section className="studio-panel grid justify-items-center gap-4 px-5 py-24 text-center">
        <Film className="size-9 text-primary-ink" />
        <h2 className="text-xl font-semibold">Your private video library</h2>
        <p className="text-muted-foreground">
          Sign in to replay clips and download your videos.
        </p>
        <Button onClick={() => signIn()}>Sign in</Button>
      </section>
    );
  return <History key={account.id} userId={account.id} />;
}

function History({ userId }: { userId: string }) {
  const {
    data: videos,
    error,
    refetch,
  } = useQuery({ queryKey: ["videos", userId], queryFn: getVideosQuery });
  if (error)
    return (
      <p role="alert">
        {error.message}
        <Button variant="link" onClick={() => refetch()}>
          Check again
        </Button>
      </p>
    );
  if (!videos) return <VegmoLoader compact />;
  if (!videos.length)
    return (
      <>
        <p className="mb-6">
          No videos yet. Pick a studio to start your first draft.
        </p>
        <Shortcuts />
      </>
    );
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {videos.map((video) => (
        <Creation key={video.id} video={video} userId={userId} />
      ))}
    </div>
  );
}

function Creation({ video, userId }: { video: Video; userId: string }) {
  const router = useRouter();
  const client = useQueryClient();
  const render = useVideoRun(video.run, undefined, video.status);
  const ready = video.status === "ready" || render.ready;
  const failure =
    video.errorMessage ||
    render.error ||
    (video.status === "failed" ? "Video generation failed." : null);
  const remove = useMutation({
    mutationFn: deleteVideoMutation,
    onSuccess: () => client.invalidateQueries({ queryKey: ["videos", userId] }),
  });
  const reuse = useMutation({
    mutationFn: async () => {
      const copy = crypto.randomUUID();
      const { studio = "create-video", shot, ad, ...settings } = video.settings;
      const draft = newDraft();
      if (settings.motionMode === "character-swap") {
        settings.seconds = draft.seconds;
        settings.ratio = "16:9";
      }
      await set(draftKey(studio, copy, userId), {
        ...draft,
        ...settings,
        ...(ad && {
          product: ad.product,
          audience: ad.audience,
          template: ad.template,
          adMode: ad.creator ? "creator" : "product",
        }),
        settings: ad
          ? {
              Style: ad.style,
              Appearance: ad.creator?.appearance ?? "",
              Voice: ad.creator?.voice ?? "Natural",
              Language: ad.creator?.language ?? "",
              Script: ad.creator?.script ?? "",
            }
          : (shot ?? draft.settings),
      });
      const query = new URLSearchParams({ copy });
      if (video.references.length)
        query.set("missing", video.references.join(", "));
      router.push(routes.studio(studio) + "?" + query);
    },
  });
  const pending = remove.isPending || reuse.isPending;
  return (
    <article className="studio-panel grid content-start gap-3 p-4">
      <div className="media-well grid aspect-video place-items-center">
        {ready ? (
          <PreviewVideo
            src={videoMediaUrl(video.id)}
            label="Your video"
            controls
          />
        ) : failure ? (
          <p role="alert" className="px-4 text-center text-sm text-destructive">
            {failure}
          </p>
        ) : (
          <p role="status" className="flex items-center gap-2 text-sm">
            <Spinner />
            {render.label}
          </p>
        )}
      </div>
      <strong>
        {video.settings.studio &&
          video.settings.studio !== "create-video" &&
          `${video.settings.motionMode === "character-swap" ? "Character Swap" : studios[video.settings.studio].title} · `}
        {video.model} · {Number(video.settings.seconds.toFixed(2))}s ·{" "}
        {video.settings.quality}
      </strong>
      <p className="line-clamp-2 text-muted-foreground">
        {video.settings.ad?.product ||
          video.settings.prompt ||
          (video.settings.studio === "motion-transfer" &&
            (video.settings.motionMode === "character-swap"
              ? "New character and original video"
              : "Subject photo and movement video"))}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          disabled={pending}
          onClick={() => reuse.mutate()}
        >
          {reuse.isPending && <Spinner />}
          Reuse settings
        </Button>
        {ready && (
          <Button
            nativeButton={false}
            render={
              <a href={videoMediaUrl(video.id, true)} download="vegmo.mp4" />
            }
          >
            <Download />
            MP4
          </Button>
        )}
        {(ready || video.status === "failed") && (
          <Dialog>
            <DialogTrigger
              render={
                <Button
                  aria-label="Delete creation"
                  variant="ghost"
                  size="icon"
                  className="ml-auto"
                />
              }
            >
              <Trash2 />
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Delete this creation?</DialogTitle>
              <DialogDescription>
                This permanently removes the clip and its settings.
              </DialogDescription>
              <Button
                variant="destructive"
                disabled={pending}
                onClick={() => remove.mutate(video.id)}
              >
                {remove.isPending && <Spinner />} Delete permanently
              </Button>
              {remove.error && <p role="alert">{remove.error.message}</p>}
            </DialogContent>
          </Dialog>
        )}
      </div>
      {reuse.error && <p role="alert">{reuse.error.message}</p>}
    </article>
  );
}
