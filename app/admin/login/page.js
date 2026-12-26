import { Suspense } from "react";
import { AdminLoginView } from "@/components/admin/AdminAuthViews";
export default function AdminLoginPage() { return <Suspense fallback={null}><AdminLoginView /></Suspense>; }
