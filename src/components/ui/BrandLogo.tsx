/* eslint-disable @next/next/no-img-element -- small static brand files */

/**
 * B2B Business Network logo. `light` is for navy surfaces; the default one switches
 * to the light version by itself in the dark theme. Set the width through className.
 */
export function BrandLogo({ light = false, className = "w-[118px]" }: { light?: boolean; className?: string }) {
  const size = { width: 720, height: 355, className: `h-auto ${className}` };
  if (light) return <img alt="" src="/images/brand/logo-light.webp" {...size} />;
  return (
    <>
      <img alt="" src="/images/brand/logo.webp" {...size} className={`${size.className} [[data-theme=dark]_&]:hidden`} />
      <img alt="" src="/images/brand/logo-light.webp" {...size} className={`${size.className} hidden [[data-theme=dark]_&]:block`} />
    </>
  );
}
