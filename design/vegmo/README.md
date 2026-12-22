# Vegmo interface review

These screenshots show the local Next.js app. The [Higgsfield references](../README.md) and the [UI kit](../ui-kit/README.md) are separate.

| Screen | Dark desktop | Light desktop | Dark phone | Light phone |
| --- | --- | --- | --- | --- |
| Explore | [1440px](explore-dark-1440.jpg) | [1440px](explore-light-1440.jpg) | [390px](explore-dark-390.jpg) | [390px](explore-light-390.jpg) |
| Sign in | [1440px](sign-in-dark-1440.jpg) | [1440px](sign-in-light-1440.jpg) | [390px](sign-in-dark-390.jpg) | [390px](sign-in-light-390.jpg) |
| Create Video | [1440px](create-video-dark-1440.jpg) | [1440px](create-video-light-1440.jpg) | [390px](create-video-dark-390.jpg) | [390px](create-video-light-390.jpg) |
| Cinema Studio | [1440px](cinema-studio-dark-1440.jpg) | [1440px](cinema-studio-light-1440.jpg) | [390px](cinema-studio-dark-390.jpg) | [390px](cinema-studio-light-390.jpg) |
| Ads Studio | [1440px](ads-studio-dark-1440.jpg) | [1440px](ads-studio-light-1440.jpg) | [390px](ads-studio-dark-390.jpg) | [390px](ads-studio-light-390.jpg) |
| Motion Transfer | [1440px](motion-transfer-dark-1440.jpg) | [1440px](motion-transfer-light-1440.jpg) | [390px](motion-transfer-dark-390.jpg) | [390px](motion-transfer-light-390.jpg) |
| Pricing | [1440px](pricing-dark-1440.jpg) | [1440px](pricing-light-1440.jpg) | [390px](pricing-dark-390.jpg) | [390px](pricing-light-390.jpg) |
| My Creations | [1440px](my-creations-dark-1440.jpg) | [1440px](my-creations-light-1440.jpg) | [390px](my-creations-dark-390.jpg) | [390px](my-creations-light-390.jpg) |

Phone captures of Cinema Studio and Ads Studio show the settings sheets. The signed-out My Creations screen protects private video history. Tests supply account and render examples only inside Playwright.

## Review locally

Run `npm run dev`. Open an example, edit the direction, change duration and reload. Drafts and local files stay in this browser. Generate saves a valid guest draft before opening sign-in.

Run `npm run test:ui` with Playwright Chromium installed. To use an existing Chrome installation in PowerShell, set `$env:PLAYWRIGHT_CHANNEL = "chrome"`. Set `$env:VEGMO_CAPTURE = "1"` for that run to regenerate the screenshots.

## Service boundaries

Better Auth uses Neon and Drizzle for accounts and sessions. See [auth setup](../../docs/auth.md). The UI test server sets `NEXT_PUBLIC_VEGMO_API=enabled` for intercepted test requests. Leave that flag unset for normal development until the billing and rendering endpoints are ready. The browser quote is for display. No server reservation, payment, render or refund occurs in this preview.
