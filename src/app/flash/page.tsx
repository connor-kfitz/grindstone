import Link from "next/link";

import type { Metadata } from "next";
import { FlashMode } from "@/components/flash/flash-mode";
import { buttonVariants } from "@/components/ui/button";
import { loadDrills } from "@/lib/drills";

export const metadata: Metadata = { title: "Flash mode · Grindstone" }

export default function FlashPage() {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <Link href="/" className={buttonVariants({ variant: "ghost", size: "sm", className: "-ml-2.5 self-start" })}>
        <span aria-hidden>← </span>Home
      </Link>
      <FlashMode drills={loadDrills()}/>
    </main>
  );
}
