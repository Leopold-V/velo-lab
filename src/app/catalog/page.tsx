import { CatalogPage } from "@/components/catalog";
import { getCatalog } from "@/lib/catalog";

export default function CatalogRoute() {
  return (
    <main className="w-full flex-1">
      <CatalogPage catalog={getCatalog()} />
    </main>
  );
}
