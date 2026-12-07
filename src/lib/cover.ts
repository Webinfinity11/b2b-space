/** Card photo when a company or offer has none of its own: a stock picture that stays the same for the same item. */
export function stockCover(key: string) {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return `/images/tile-${h % 9}.jpg`;
}
