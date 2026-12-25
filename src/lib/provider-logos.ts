import { providers } from "./pricing";

export const logos = Object.fromEntries(
  Object.keys(providers).map(id => [id, "/providers/" + id + ".svg"]),
);
