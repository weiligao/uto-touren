import { HomeView } from "@/app/views/HomeView";

// Render on every request, like the German home page, so the tours are current.
export const dynamic = "force-dynamic";

export default async function EnglishHome() {
  return HomeView({ locale: "en" });
}
