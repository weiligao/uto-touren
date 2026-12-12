import { TourTypeView, tourTypeMetadata } from "@/app/views/TourTypeView";
import type { Metadata } from "next";

// Render on every request, like the home page, so the listed tours are current.
export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return tourTypeMetadata("de", (await props.params).slug);
}

export default async function TourTypePageView(props: Props) {
  return TourTypeView({ locale: "de", slug: (await props.params).slug });
}
