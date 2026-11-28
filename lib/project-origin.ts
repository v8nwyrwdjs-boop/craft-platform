export type OriginCatalogue = {
  directions: readonly { slug: string }[];
  types: readonly { slug: string }[];
  products: readonly { slug: string }[];
  concepts: readonly { id: string }[];
};

/** Проект можно сохранить только из направления, типа или концепции, которые есть в каталоге. */
export function isKnownOrigin(type: string, slug: string, catalogue: OriginCatalogue): boolean {
  if (type === "direction") return catalogue.directions.some((item) => item.slug === slug) || catalogue.types.some((item) => item.slug === slug);
  if (type === "concept") return catalogue.products.some((item) => item.slug === slug) || catalogue.concepts.some((item) => item.id === slug);
  return false;
}
