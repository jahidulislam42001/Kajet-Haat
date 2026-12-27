import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";

/** Lets people add the site to their phone's home screen, where it opens like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND.name, short_name: BRAND.name, description: BRAND.line, lang: "bn", start_url: "/", display: "standalone",
    background_color: "#FFCB2E", theme_color: "#DB1A6B", icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
