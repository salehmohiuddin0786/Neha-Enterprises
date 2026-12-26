import { Suspense } from "react";
import { LoginClient } from "@/components/auth/LoginClient";
export const metadata = { title: "Sign In (Demo) | NEHA ENTERPRISES" };
export default function LoginPage() {
  return <Suspense fallback={<div className="p-10 text-center text-muted-text">Loading...</div>}><LoginClient /></Suspense>;
}
