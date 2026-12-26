import { Home } from "@/components/Home";
import { getSeries } from "@/lib/content";

export default async function Page() {
  return <Home series={await getSeries()} />;
}
