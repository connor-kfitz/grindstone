"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { languageIds, languageLabel, parseLanguage } from "@/lib/helpers";
import type { DrillLanguageId } from "@/types/runner.types";

const items = languageIds.map((language) => ({ value: language, label: languageLabel(language) }));

export function LanguageSelect({ value, onChange }: { value: DrillLanguageId; onChange: (language: DrillLanguageId) => void }) {
  return (
    <Select
      items={items}
      value={value}
      onValueChange={(next) => {
        const picked = parseLanguage(next);
        if (picked) onChange(picked);
      }}
    >
      <SelectTrigger aria-label="Language" className="min-w-36">
        <SelectValue/>
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}
