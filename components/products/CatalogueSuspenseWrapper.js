import { Suspense } from "react";
import { CatalogueBrowser } from "@/components/products/CatalogueBrowser";

export function CatalogueSkeleton() {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 flex flex-col gap-6 animate-pulse">
      <div className="h-4 w-48 bg-surface-container-high rounded-full" />
      <div className="h-64 rounded-xl bg-warm-cream border border-outline-variant" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} className="h-72 rounded-lg bg-surface-container border border-outline-variant" />
        ))}
      </div>
    </div>
  );
}

export function CatalogueSuspenseWrapper(props) {
  return (
    <Suspense fallback={<CatalogueSkeleton />}>
      <CatalogueBrowser {...props} />
    </Suspense>
  );
}
