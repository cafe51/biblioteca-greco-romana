import CatalogClient from "@/components/CatalogClient";
import { BOOKS } from "@/data/books";

export default function HomePage() {
  return <CatalogClient books={BOOKS} />;
}
