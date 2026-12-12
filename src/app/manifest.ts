import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LLM Registry",
    short_name: "LLM Registry",
    description: "Compare API costs and explore language model benchmarks.",
    start_url: "/",
    display: "standalone",
    background_color: "#0a0f14",
    theme_color: "#007758",
    icons: [
      {
        src: "/registry.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
