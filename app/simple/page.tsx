import type { Metadata } from "next";
import { SimpleView } from "@/components/ui/SimpleView";

export const metadata: Metadata = { alternates: { canonical: "/simple" } };

export default function SimplePage() {
  return (
    <>
      <SimpleView mode="2d" />
    </>
  );
}
