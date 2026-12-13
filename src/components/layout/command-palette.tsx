"use client";

import { Command } from "cmdk";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import prices from "@/data/prices.json";
import { matchesPrice, formatRate, modelPath, providerLabel, providers, rateKey } from "@/lib/pricing";

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (value: boolean) => void;
}) {
  const router = useRouter();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="p-0 gap-0 bg-card rounded-2xl">
        <DialogTitle className="sr-only">Find a model</DialogTitle>
        <DialogDescription className="sr-only">
          Search by provider, name or API ID to see pricing and limits.
        </DialogDescription>
        <Command
          label="Models"
          filter={(value, query, keywords) => (matchesPrice(query, value, ...(keywords ?? [])) ? 1 : 0)}
        >
          <div className="flex gap-2 items-center border-b px-5 py-4">
            <Search size={18} className="text-muted-foreground" />
            <Command.Input className="w-full mr-6 outline-none" placeholder="Search models or providers…" />
          </div>
          <div className="flex justify-between text-xs text-muted-foreground px-5 py-3">
            <span>{prices.rates.length} API listings</span>
            <span>Input / output per 1M</span>
          </div>
          <Command.List className="max-h-[55dvh] overflow-y-auto p-2 pt-0">
            <Command.Empty className="text-sm text-center text-muted-foreground py-6">
              No matching models.
            </Command.Empty>
            {prices.rates
              .toSorted((a, b) => (b.released ?? "").localeCompare(a.released ?? ""))
              .map((r) => (
                <Command.Item
                  key={rateKey(r)}
                  value={rateKey(r)}
                  keywords={[providers[r.provider].name + " " + r.name]}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg cursor-pointer text-sm data-[selected=true]:bg-muted"
                  onSelect={() => {
                    onOpenChange(false);
                    router.push(modelPath(r));
                  }}
                >
                  <span className="font-medium">
                    {r.name}
                    <span className="block font-normal text-xs text-muted-foreground">
                      {providerLabel(r)}
                    </span>
                  </span>
                  <span className="font-mono text-xs shrink-0">
                    {formatRate(r.input)} / {formatRate(r.output)}
                  </span>
                </Command.Item>
              ))}
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
