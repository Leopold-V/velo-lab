import { Suspense } from "react";
import { ComparePage } from "@/components/compare";
import { getCatalog } from "@/lib/catalog";

export default function CompareRoute() {
  return (
    <main className="w-full flex-1">
      <Suspense>
        <ComparePage catalog={getCatalog()} />
      </Suspense>
    </main>
  );
}
