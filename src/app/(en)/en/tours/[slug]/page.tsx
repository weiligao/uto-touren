import { TourTypeView, tourTypeMetadata } from "@/app/views/TourTypeView";
import type { Metadata } from "next";

// Render on every request, like the home page, so the listed tours are current.
export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return tourTypeMetadata("en", (await props.params).slug);
}

export default async function EnglishTourTypePage(props: Props) {
  return TourTypeView({ locale: "en", slug: (await props.params).slug });
}
