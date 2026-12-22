# Vegmo interface

Vegmo is a private video workspace for creators and advertisers. The primary action is Generate with the credit cost visible. See the [product plan](docs/plans/2026-12-19-vegmo.md) for pricing and supported inputs.

## Reference and journey

- [Higgsfield](https://higgsfield.ai/) uses a compact black header, wide feature carousel and smaller tool shortcuts. Keep media above the fold and reserve the bright accent for actions.
- The December 18 Create Video capture shows a charcoal composer, nested model art, paired uploads, a pinned Generate button and three illustrated steps in a large preview. Use that hierarchy for each studio.
- TWE Shipper's Studio shell supplies the tool grid and navigation pattern. Favor the reference over its team and chat features.
- Open an example, change duration and verify that the price and model update. Refresh and check that the draft and attachments survive. Keep access to the draft when sign-in is dismissed.

## Visual system

Before designing or building a screen, open [the Vegmo UI kit](design/ui-kit/README.md). Use the existing [shadcn components](components/ui) and [global OKLCH tokens](app/globals.css). The interactive kit previews both appearances. Dark is the starting appearance. Light uses the same layouts and keeps the video stage dark.

Use Inter, medium-weight navigation, compact 13–15px control text and tightly tracked bold display titles. Black canvas, graphite controls, subtle white hairlines, off-white type and electric yellow-green actions. Keep rich colors in the cinematic art. Use a custom folded V mark, lucide icons and existing shadcn primitives. A later blue comparison can swap the accent token.

## Behavior

The Cloud Study preview uses eight seconds of [Sergei Skrynnik's sunset footage on Pexels](https://www.pexels.com/video/time-lapse-of-clouds-in-sky-during-sunset-11949778/). The remaining examples use original AI-generated stills for prompt inspiration.

Keep a single horizontal navigation and an obvious path back to Explore. Collapse navigation and auxiliary controls on phones. Use focus rings, named controls and motion preferences. Preview media must be distinguishable from personal renders. Avoid promotions, invented account data, public posts and any admin surface.
