import { Suspense } from "react";
import { notFound } from "next/navigation";
import { modes } from "@/lib/vegmo";
import { Workspace } from "@/components/studio/workspace";
import { VegmoLoader } from "@/components/vegmo-loader";

export function generateStaticParams() {
  return modes.map((studio) => ({ studio }));
}
export default function StudioPage(props: PageProps<"/[studio]">) {
  return (
    <Suspense fallback={<VegmoLoader />}>
      <StudioRoute {...props} />
    </Suspense>
  );
}
async function StudioRoute({ params }: PageProps<"/[studio]">) {
  const { studio } = await params;
  const mode = modes.find((id) => id === studio);
  if (!mode) notFound();
  return <Workspace studio={mode} />;
}
