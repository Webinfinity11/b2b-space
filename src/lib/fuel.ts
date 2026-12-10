/** Fuel sales exist only for these companies (by profile slug). */
export const FUEL_SELLER_SLUGS = ["gulf"];

/** Default discount per litre, in GEL, for a newly added fuel. */
export const FUEL_DISCOUNT = "0.25";

export const isFuelSeller = (slug: string | null | undefined) => Boolean(slug && FUEL_SELLER_SLUGS.includes(slug));

/** A fuel as the order form needs it (plain values, safe to pass to the browser). */
export type FuelOption = { id: string; name: string; octane: string | null; note: string | null; price: number | null; discount: number };
