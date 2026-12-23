import { Review } from "@/components/review";
import { getBikeBuilds } from "@/lib/bike-builds";
import { getCatalog } from "@/lib/catalog";

export default function ReviewPage() {
  return (
    <main className="w-full flex-1">
      <Review catalog={getCatalog()} builds={getBikeBuilds()} />
    </main>
  );
}
