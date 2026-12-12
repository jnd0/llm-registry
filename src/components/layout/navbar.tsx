import { benchmarks, flattenedModels } from "@/lib/registry-data";
import { NavbarClient } from "./navbar-client";

export function Navbar() {
  return (
    <NavbarClient
      models={flattenedModels
        .filter((m) => m.tier !== "discovered")
        .map(({ id, name, provider, isOpenSource }) => ({ id, name, provider, isOpenSource }))}
      benchmarks={benchmarks.map(({ id, name, category }) => ({ id, name, category }))}
    />
  );
}
