import "server-only";
import { icons } from "@iconify-json/logos";
import { providers } from "./pricing";
export const logos = Object.fromEntries(
  Object.entries(providers).map(([key, { logo }]) => {
    const icon = icons.icons[logo];
    return [
      key,
      icon
        ? "data:image/svg+xml," +
          encodeURIComponent(
            `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${icon.width ?? icons.width ?? 16} ${icon.height ?? icons.height ?? 16}">${icon.body}</svg>`,
          )
        : "",
    ];
  }),
);
