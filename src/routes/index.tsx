import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const AirportMap = lazy(() => import("@/components/AirportMap"));

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Airport Passport — Map the airports you've visited" },
      {
        name: "description",
        content:
          "Interactive world map of major international airports. Tap a pin to mark airports you've visited and track your travel passport.",
      },
      { property: "og:title", content: "Airport Passport" },
      {
        property: "og:description",
        content: "Mark every major international airport you've ever visited on a world map.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <Suspense
      fallback={
        <div className="flex h-screen w-screen items-center justify-center bg-[#aadaff] text-slate-700">
          Loading map…
        </div>
      }
    >
      <AirportMap />
    </Suspense>
  );
}
