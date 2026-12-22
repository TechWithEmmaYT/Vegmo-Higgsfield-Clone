# Vegmo UI kit

[Open the interactive kit](index.html) · [Global theme](../../app/globals.css) · [Components](../../components/ui) · [Screen references](../README.md)

| Dark | Light |
| --- | --- |
| [![Dark mode preview](dark.png)](dark.png) | [![Light mode preview](light.png)](light.png) |
| [Phone preview](dark-phone.png) | [Phone preview](light-phone.png) |

Open the local HTML file in a browser. Switch appearances, select swatches to copy their OKLCH values and test the Generate quote with a different duration. Sample actions stay local. The file embeds its assets, font and components so it can be viewed offline.

## Visual direction

Use one compact control system for Explore and all four studios. The [Create Video reference](../higgsfield-create-video-2026-12-18.png) sets the hierarchy. The darkest plane holds the picture. A slightly lighter panel groups related decisions. Controls sit one step above the panel. Keep the Generate action visible with its exact price.

The [TechWithEmma kit catalog](https://techwithemma.com/ui/kit/) informed the structure. Shipper's [Technical](https://techwithemma.com/ui/kit/technical) kit informed density and number alignment. [Minimal](https://techwithemma.com/ui/kit/minimal) informed the light surfaces. Vegmo uses its own sampled palette, folded V, typography, radii and controls.

## Theme contract

The source of truth is [app/globals.css](../../app/globals.css). Use shadcn semantic utilities in components. All brand, foreground, surface and status colors resolve to OKLCH. Toggle `.dark` on the HTML root. Light uses `:root`. Both share dimensions, content and hierarchy. Dark is the initial appearance. A blue accent comparison can happen later.

| Use | Token pair | Behavior |
| --- | --- | --- |
| Page | `background`, `foreground` | Near black in dark mode, cool paper in light mode |
| Composer and cards | `card`, `card-foreground` | Separate the panel from the preview with a hairline |
| Control fill | `secondary`, `secondary-foreground` | Use `input` for the field boundary and `accent` for hover |
| Menu and dialog | `popover`, `popover-foreground` | Reserve elevation for floating elements |
| Main action | `primary`, `primary-foreground` | Lime with dark lettering in both modes |
| Standalone accent text | `primary-ink`, `selection` | Lime text on graphite and deep olive on pale green |
| Media | `media`, `on-media` | Always a dark backing. Place controls over a scrim |
| Status | `success`, `warning`, `info`, `destructive` | Pair color with Ready, Queued, Rendering or Failed text |
| Focus | `ring` | Maintain a visible outline outside the control |

Use `--primary-ink` for text links and small selected icons on neutral surfaces. Keep the bright `--primary` fill for actions and marks. Use `--border` for decorative separation and the stronger `--input` outline for editable controls.

## Type and geometry

- **Inter Variable** carries headings and controls. Display is 48/50, heading 24/30, title 18/24, body 14/21, label 13/18 and metadata 12/16. Use tabular numbers for credits, durations and balances.
- **Spacing** follows 4, 8, 12, 16, 20, 24, 32 and 48 px. Start with 12 px between related fields and 20 px inside a panel.
- **Corners** use 10 px for controls, 14 px for media, 18 px for panels and 24 px for dialogs. Fully round shapes are reserved for switches, avatar images and small indicators.
- **Interaction** uses 32 px compact controls, 40 px default controls and a 48 px Generate action. Provide 44 px touch targets on phones. Use 16–20 px Lucide icons and accessible names on icon-only controls.
- **Motion** uses 120 ms for a state change and 180 ms for an entrance. Honor reduced motion. Pause offscreen media and keep previews muted.

## Component inventory

| Component | Vegmo usage |
| --- | --- |
| [Button](../../components/ui/button.tsx) | Use `variant="generate"` with a diamond and integer cost. Secondary actions stay neutral. |
| [Badge](../../components/ui/badge.tsx) | Render states, model availability and short labels |
| [Input](../../components/ui/input.tsx) | Project names, search, audience and account fields |
| [Textarea](../../components/ui/textarea.tsx) | Editable prompt with a persistent label |
| [Checkbox](../../components/ui/checkbox.tsx) | Explicit choices such as keeping an uploaded reference |
| [Switch](../../components/ui/switch.tsx) | Immediate settings such as synchronized audio |
| [Tabs](../../components/ui/tabs.tsx) | Related input views with keyboard navigation |
| [Card](../../components/ui/card.tsx) | Preview, project or model with a restrained boundary |
| [Alert](../../components/ui/alert.tsx) | Explain a failure and the next safe action |
| [Avatar](../../components/ui/avatar.tsx) | Compact account identity with initials fallback |
| [Progress](../../components/ui/progress.tsx) | Known file upload progress. Use text states for unknown render duration. |
| [Table](../../components/ui/table.tsx) | Right-aligned credit amounts and account transactions |

## Studio patterns

1. **Model and cost.** Auto shows its resolved model. At 720p landscape, eight seconds on Veo costs 96 credits. Ten seconds selects Seedance at 240 credits. An incompatible manual choice stays selected and blocks Generate until corrected.
2. **Reference well.** Keep an empty upload target and its populated state the same size. Label the role of each attachment. Give every removable item a keyboard-accessible action.
3. **Camera controls.** Keep the control name on the left and the current value on the right. Mark the selected row with an outline and check. Equipment choices guide the model.
4. **Job and billing states.** Keep prompts intact during authentication, checkout and retries. Confirm credits returned only after settlement. Treat the examples here as visual specimens. The [product plan](../../docs/plans/2026-12-19-vegmo.md) governs live behavior.

## Maintaining the preview

The standalone [preview source](preview.tsx) imports the same primitives and quote function as the project. [Preview CSS](preview.css) arranges the examples. Edit shared colors in the global stylesheet. With project dependencies installed and `esbuild` available to Node, run `node design/ui-kit/export.cjs` from the repository root to refresh the local HTML. Refresh both screenshots after a visual change.
