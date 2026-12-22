import { currentAccount } from "@/lib/session";

export async function GET() {
  const account = await currentAccount();
  return Response.json(account, {
    status: account ? 200 : 401,
    headers: { "Cache-Control": "private, no-store" },
  });
}
