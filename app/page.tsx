import { SimpleView } from "@/components/ui/SimpleView";
import { SkipToggle } from "@/components/ui/SkipToggle";

// Phase 2: the 3D canvas is added in Phase 3. The server-rendered HTML here is the
// same content the 3D view overlays, so text is visible before any WebGL loads.
export default function Home() {
  return (
    <>
      <SkipToggle current="3d" />
      <SimpleView />
    </>
  );
}
