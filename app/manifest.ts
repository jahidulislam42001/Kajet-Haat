import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";

/** Lets people add the site to their phone's home screen, where it opens like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND.name, short_name: BRAND.name, description: BRAND.line, lang: "bn", start_url: "/", display: "standalone",
    background_color: "#0C2D35", theme_color: "#0C2D35", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
