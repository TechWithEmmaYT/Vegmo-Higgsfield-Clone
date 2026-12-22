import { task } from "@trigger.dev/sdk";

export const vegmoHealthCheck = task({
  id: "vegmo-health-check",
  run: async (_, { ctx }) => ({
    app: "Vegmo",
    environment: ctx.environment.type,
    status: "ok",
  }),
});
