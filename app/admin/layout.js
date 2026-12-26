import { AdminProvider } from "@/components/admin/AdminProvider";

export const metadata = {
  title: "Admin ERP Portal | NEHA ENTERPRISES",
  description: "Demonstration business ERP, inventory, finance and storefront management portal.",
};

export default function AdminLayout({ children }) {
  return <AdminProvider>{children}</AdminProvider>;
}
