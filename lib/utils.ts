export { cn } from "cn";

export function message(error: unknown) {
  return error instanceof Error ? error.message : "Please try again.";
}
