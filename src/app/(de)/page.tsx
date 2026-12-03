import { HomeView } from "@/app/views/HomeView";

// Render on every request. Without this, Next prerenders the page at build time and
// the tours in the initial HTML would be frozen until the next deploy.
export const dynamic = "force-dynamic";

export default async function Home() {
  return HomeView({ locale: "de" });
}
