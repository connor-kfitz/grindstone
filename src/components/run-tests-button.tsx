import { Loader2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useModifierKey } from "@/hooks/use-modifier-key";

export function RunTestsButton({ busy, disabled = false, onRun }: { busy: boolean; disabled?: boolean; onRun: () => void }) {
  const modifierKey = useModifierKey();
  return (
    <Button disabled={busy || disabled} onClick={onRun} aria-keyshortcuts="Control+Enter Meta+Enter">
      {busy && <Loader2Icon aria-hidden className="animate-spin motion-reduce:animate-none"/>}
      Run tests
      <kbd aria-hidden className="ml-1 hidden rounded border border-primary-foreground/25 px-1 font-sans text-[0.7rem] opacity-80 sm:inline">{`${modifierKey} ↵`}</kbd>
    </Button>
  );
}
