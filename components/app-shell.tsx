"use client";
import {
  Suspense,
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import { ThemeProvider } from "next-themes";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { VegmoLoader } from "./vegmo-loader";
import { Navigation } from "./navigation";
import type { Account } from "@/types/account";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { getAccountQuery } from "@/lib/api";

const Login = dynamic(() => import("./auth-login"));
const AccountPanel = dynamic(() => import("./account-panel"));
type Panel = "auth" | "account";

const SessionContext = createContext<{
  account: Account | null;
  googleEnabled: boolean;
  signIn: () => void;
  inspect: () => void;
} | null>(null);

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("AppShell required");
  return session;
}

type ShellProps = {
  children: ReactNode;
  initialAccount: Account | null;
  googleEnabled: boolean;
};

export function AppShell(props: ShellProps) {
  const [client] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={client}>
      <SessionProvider {...props} />
    </QueryClientProvider>
  );
}

function SessionProvider({
  children,
  initialAccount,
  googleEnabled,
}: ShellProps) {
  const { data: account } = useQuery({
    queryKey: ["account"],
    queryFn: getAccountQuery,
    initialData: initialAccount,
    refetchInterval: (query) =>
      query.state.data?.awaitingCredits
        ? 4000
        : query.state.data
          ? 60000
          : false,
    retry: false,
  });
  const [panel, show] = useState<Panel | null>(null);

  return (
    <ThemeProvider
      attribute="class"
      storageKey="vegmo-theme"
      defaultTheme="dark"
      enableSystem={false}
      disableTransitionOnChange
    >
      <SessionContext.Provider
        value={{
          account,
          googleEnabled,
          signIn: () => show("auth"),
          inspect: () => show("account"),
        }}
      >
        <Suspense fallback={<div className="h-16" />}>
          <Navigation />
        </Suspense>
        {children}
        <Dialog
          open={panel === "auth" || (panel === "account" && !!account)}
          onOpenChange={(open) => {
            if (!open) show(null);
          }}
        >
          <Suspense
            fallback={
              <DialogContent>
                <DialogTitle className="sr-only">Loading</DialogTitle>
                <VegmoLoader compact />
              </DialogContent>
            }
          >
            {panel === "auth" && <Login />}
            {panel === "account" && account && (
              <AccountPanel account={account} />
            )}
          </Suspense>
        </Dialog>
      </SessionContext.Provider>
    </ThemeProvider>
  );
}
