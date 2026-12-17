/* eslint-disable @next/next/no-img-element -- small static brand files */

/**
 * B2B Business Network logo. `light` is for navy surfaces; the default one switches
 * to the light version by itself in the dark theme. One size everywhere.
 */
export function BrandLogo({ light = false }: { light?: boolean }) {
  const size = { width: 480, height: 236, className: "h-auto w-[120px]" };
  if (light) return <img alt="" src="/images/brand/logo-light.webp" {...size} />;
  return (
    <>
      <img alt="" src="/images/brand/logo.webp" {...size} className={`${size.className} [[data-theme=dark]_&]:hidden`} />
      <img alt="" src="/images/brand/logo-light.webp" {...size} className={`${size.className} hidden [[data-theme=dark]_&]:block`} />
    </>
  );
}
