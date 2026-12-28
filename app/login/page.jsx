import { Suspense } from "react";
import { LoginClient } from "@/components/auth/LoginClient";
import { FormSkeleton } from "@/components/ui/LoadingSystem";
export const metadata = { title: "Sign In (Demo) | NEHA ENTERPRISES" };
export default function LoginPage() {
  return (
    <Suspense fallback={<div className="max-w-lg mx-auto p-6 sm:p-10"><FormSkeleton fields={4} /></div>}>
      <LoginClient />
    </Suspense>
  );
}
