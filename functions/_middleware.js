import { researchPath } from "../src/lib/model-links.ts";
import { handleRequest } from "../src/lib/page-request.js";

export function onRequest(context) {
  return handleRequest(context, researchPath);
}
