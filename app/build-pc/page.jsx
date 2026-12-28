import { PcBuilderClient } from "@/components/pc-builder/PcBuilderClient";

export const metadata = {
  title: "Custom PC Builder | NEHA ENTERPRISES",
  description: "Interactive custom PC builder with 16 compatibility rules, power estimation and budget tracking (demo mode).",
};

export default function BuildPcPage() {
  return <PcBuilderClient />;
}
