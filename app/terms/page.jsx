import { INFO_PAGES } from "@/data/infoPages";
import { InfoPageLayout } from "@/components/info/InfoPageLayout";
export const metadata = { title: "Terms of Service (Draft) | NEHA ENTERPRISES" };
export default function TermsPage() { return <InfoPageLayout page={INFO_PAGES.terms} />; }
