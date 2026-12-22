import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "./globals.css";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { currentAccount } from "@/lib/session";
import { VegmoLoader } from "@/components/vegmo-loader";

export const viewport: Viewport = { interactiveWidget: "resizes-content" };

export const metadata: Metadata = {
  title: "Vegmo — AI Video Studio",
  description:
    "Explore cinematic shots and direct a video with Vegmo’s video, cinema, advertising and motion tools.",
  icons: { icon: "/vegmo.svg" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className="vegmo h-full antialiased"
    >
      <body className="min-h-full flex flex-col">
        <Suspense fallback={<VegmoLoader />}>
          <SessionShell>{children}</SessionShell>
        </Suspense>
      </body>
    </html>
  );
}

async function SessionShell({ children }: { children: React.ReactNode }) {
  const account = await currentAccount();
  const googleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET,
  );
  return (
    <AppShell initialAccount={account} googleEnabled={googleEnabled}>
      {children}
    </AppShell>
  );
}
