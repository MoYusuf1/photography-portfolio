import { Admin } from "@/components/Admin";

// A page only when Sanity is connected: see pageExtensions in next.config.ts.
export default function Page() {
  return <Admin />;
}
