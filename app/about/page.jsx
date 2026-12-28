import { INFO_PAGES } from "@/data/infoPages";
import { InfoPageLayout } from "@/components/info/InfoPageLayout";
export const metadata = { title: "About | NEHA ENTERPRISES" };
export default function AboutPage() { return <InfoPageLayout page={INFO_PAGES.about} />; }
