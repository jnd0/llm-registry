import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LLM Registry",
    short_name: "LLM Registry",
    description: "Compare language model API costs, context windows and features.",
    start_url: "/",
    display: "standalone",
    background_color: "#f8f9fc",
    theme_color: "#3655ed",
    icons: [
      {
        src: "/registry.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
