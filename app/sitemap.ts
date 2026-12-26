import type { MetadataRoute } from "next";
import { PUBLIC_PATHS, SITE_URL } from "@/constants/site";
import { switchLocalePath } from "@/lib/i18n/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.flatMap((path) => {
    const es = new URL(path, SITE_URL).href;
    const en = new URL(switchLocalePath(path, "en"), SITE_URL).href;
    const alternates = { languages: { es, en, "x-default": es } };
    return [
      { url: es, alternates },
      { url: en, alternates },
    ];
  });
}
