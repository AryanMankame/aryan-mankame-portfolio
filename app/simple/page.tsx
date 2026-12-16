import type { Metadata } from "next";
import { SimpleView } from "@/components/ui/SimpleView";
import { SkipToggle } from "@/components/ui/SkipToggle";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function SimplePage() {
  return (
    <>
      <SkipToggle current="2d" />
      <SimpleView />
    </>
  );
}
