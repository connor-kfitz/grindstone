import { brandPalette, brandSprite } from "@/lib/brand";
import { pixelArtLayers } from "@/lib/helpers";

const layers = pixelArtLayers(brandSprite, brandPalette);

export function BrandMark() {
  return (
    <svg aria-hidden data-slot="brand-mark" viewBox="0 0 16 16" shapeRendering="crispEdges" className="size-12 shrink-0">
      {layers.map((layer) => <path key={layer.fill} fill={layer.fill} d={layer.d}/>)}
    </svg>
  );
}
