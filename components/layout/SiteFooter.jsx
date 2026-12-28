import Link from "next/link";
import { FOOTER_COLUMNS } from "@/data/navigation";

export function SiteFooter() {
  return (
    <footer
      id="footer-v3"
      className="relative overflow-hidden bg-deep-charcoal text-on-deep-charcoal pt-12 sm:pt-16 pb-24 lg:pb-10"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 pb-10 sm:pb-12 border-b border-dark-outline-variant">
          <div className="lg:col-span-3 flex flex-col gap-3">
            <span className="font-display text-headline-lg text-on-deep-charcoal">
              NEHA ENTERPRISES
            </span>
            <p className="font-body text-body-sm text-secondary">
              Everything Tech. Anything Possible.
            </p>
            <div className="flex items-center gap-2 pt-2 flex-wrap">
              <span className="px-2.5 py-1 rounded-sm bg-dark-surface-container font-label text-label-sm">
                UPI
              </span>
              <span className="px-2.5 py-1 rounded-sm bg-dark-surface-container font-label text-label-sm">
                Cards
              </span>
              <span className="px-2.5 py-1 rounded-sm bg-dark-surface-container font-label text-label-sm">
                NetBanking
              </span>
            </div>
          </div>

          {FOOTER_COLUMNS.map((col) => (
            <div
              key={col.title}
              className="lg:col-span-2 flex flex-col gap-2 font-body text-body-sm text-secondary"
            >
              <h3 className="font-headline text-headline-sm text-on-deep-charcoal mb-1">
                {col.title}
              </h3>
              {col.links.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  className="hover:text-tertiary transition-colors w-fit"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          ))}

          <div className="lg:col-span-3 flex flex-col gap-2 font-body text-body-sm text-secondary">
            <h3 className="font-headline text-headline-sm text-on-deep-charcoal mb-1">
              Contact (Placeholders)
            </h3>
            <span>Official Address Placeholder</span>
            <span>+91 00000 00000 (Placeholder)</span>
            <span className="break-all">contact@neha-enterprises.example</span>
            <span>Business Hours Placeholder</span>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 font-body text-body-sm text-secondary">
          <p>© 2026 NEHA ENTERPRISES. Sample pricing &amp; placeholder data shown.</p>
          <p>V3 Digital Playground</p>
        </div>
      </div>

      {/* Oversized Decorative NEHA Watermark */}
      <p
        aria-hidden="true"
        className="pointer-events-none select-none font-display text-center text-on-deep-charcoal/5 leading-none mt-4 text-[72px] sm:text-[120px] lg:text-[160px]"
      >
        NEHA
      </p>
    </footer>
  );
}
