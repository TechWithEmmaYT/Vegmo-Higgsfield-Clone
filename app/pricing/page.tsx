import { Suspense } from "react";
import { VegmoLoader } from "@/components/vegmo-loader";
import SwitchPricing from "@/components/pricing-switch";

export default function PricingPage() {
  return (
    <main className="flex-1">
      <Suspense fallback={<VegmoLoader />}>
        <SwitchPricing />
      </Suspense>
    </main>
  );
}
