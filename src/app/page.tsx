import { Garage } from "@/components/garage";
import { getCatalog } from "@/lib/catalog";

export default function Home() {
  return (
    <main className="w-full flex-1">
      <Garage catalog={getCatalog()} />
    </main>
  );
}
