import { INFO_PAGES } from "@/data/infoPages";
import { InfoPageLayout } from "@/components/info/InfoPageLayout";
export const metadata = { title: "FAQ | NEHA ENTERPRISES" };
export default function FaqPage() { return <InfoPageLayout page={INFO_PAGES.faq} />; }
