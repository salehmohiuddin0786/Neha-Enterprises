import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export function AuthShell({ title, subtitle, children }) {
  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 sm:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-xl overflow-hidden border border-outline-variant bg-surface shadow-sm">
        {/* Left: V3 Branded Visual (Desktop full, Mobile compact) */}
        <div className="lg:col-span-5 bg-deep-charcoal text-on-deep-charcoal p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-tertiary text-on-tertiary font-label text-label-sm">
              DEMO ACCOUNT PORTAL
            </span>
            <h2 className="font-display text-display-md-mobile sm:text-headline-lg mt-4">
              Everything Tech. Anything Possible.
            </h2>
            <p className="font-body text-body-sm text-secondary mt-2">
              Preview personalised orders, saved builds, wishlists, addresses and support workflows using synthetic demo identities.
            </p>
          </div>
          <img
            src="/images/stitch/stitch-03-24cc3a9dca55.jpg"
            alt="Neha Enterprises tech ecosystem"
            className="hidden lg:block w-full h-56 object-cover rounded-lg border border-dark-outline-variant"
          />
          <div className="rounded-DEFAULT bg-dark-surface-container border border-dark-outline-variant p-3.5 flex items-start gap-2.5 text-xs text-secondary">
            <ShieldAlert className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <span>
              Frontend demonstration only. Real passwords, OTP delivery, external Google sign-in and HTTP-only cookie auth are deferred to backend integration.
            </span>
          </div>
        </div>

        {/* Right: Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex flex-col justify-center">
          <div className="mb-6">
            <h1 className="font-display text-headline-lg sm:text-display-md text-on-surface">
              {title}
            </h1>
            {subtitle && (
              <p className="font-body text-body-sm text-muted-text mt-1">
                {subtitle}
              </p>
            )}
          </div>
          {children}
          <div className="mt-6 pt-4 border-t border-outline-variant flex items-center justify-between text-xs font-label text-muted-text flex-wrap gap-2">
            <Link href="/" className="hover:text-on-surface underline">
              ← Continue shopping as guest
            </Link>
            <Link href="/support" className="hover:text-on-surface">
              Need help?
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
