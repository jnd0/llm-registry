import { icons } from "@iconify-json/logos";
import { providers } from "@/lib/pricing";

export const dynamic = "force-static";
export const generateStaticParams = () => Object.keys(providers).map((id) => ({ file: id + ".svg" }));

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const icon = icons.icons[providers[file.slice(0, -4)].logo];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${icon.width ?? icons.width ?? 16} ${icon.height ?? icons.height ?? 16}">${icon.body}</svg>`;
  return new Response(svg, { headers: { "Content-Type": "image/svg+xml" } });
}
