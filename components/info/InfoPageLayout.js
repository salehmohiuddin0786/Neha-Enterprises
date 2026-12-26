import Link from "next/link";
import { AlertCircle, ArrowRight } from "lucide-react";

export function InfoPageLayout({ page }) {
  if (!page) return null;

  return (
    <div className="max-w-[1080px] mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <nav aria-label="Breadcrumb" className="font-label text-label-sm text-muted-text mb-4 flex items-center gap-2">
        <Link href="/" className="hover:text-on-surface">Home</Link>
        <span>/</span>
        <span className="text-on-surface">{page.title}</span>
      </nav>

      <header className={`rounded-xl border border-outline-variant p-6 sm:p-10 mb-6 ${page.accentBg || "bg-warm-cream"}`}>
        <span className="inline-block px-3 py-1 rounded-full bg-deep-charcoal text-on-deep-charcoal font-label text-label-sm">
          {page.badge}
        </span>
        <h1 className="font-display text-display-md-mobile sm:text-display-md text-on-surface mt-3">
          {page.title}
        </h1>
        <p className="font-body text-body-md sm:text-body-lg text-on-surface/80 mt-2 max-w-2xl">
          {page.subtitle}
        </p>
      </header>

      {page.isDraft && (
        <div className="rounded-xl bg-surface-container border border-primary/40 p-4 flex items-start gap-2.5 mb-6 text-body-sm">
          <AlertCircle className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <p className="text-on-surface">
            <strong>Draft Content Notice:</strong> This page contains placeholder/draft copy pending formal review and approval by the Neha Enterprises owner.
          </p>
        </div>
      )}

      {page.sections && (
        <div className="flex flex-col gap-4">
          {page.sections.map((section) => (
            <section
              key={section.heading}
              className="rounded-xl bg-surface border border-outline-variant p-6"
            >
              <h2 className="font-headline text-headline-sm text-on-surface mb-2">
                {section.heading}
              </h2>
              <p className="font-body text-body-md text-muted-text leading-relaxed">
                {section.body}
              </p>
            </section>
          ))}
        </div>
      )}

      {page.faqs && (
        <div className="flex flex-col gap-3">
          {page.faqs.map((faq) => (
            <details
              key={faq.q}
              className="rounded-xl bg-surface border border-outline-variant p-5 group"
            >
              <summary className="font-headline text-headline-sm text-on-surface cursor-pointer list-none flex items-center justify-between gap-3">
                <span>{faq.q}</span>
                <span className="font-mono text-primary shrink-0 group-open:rotate-45 transition-transform">
                  +
                </span>
              </summary>
              <p className="font-body text-body-md text-muted-text mt-3 leading-relaxed">
                {faq.a}
              </p>
            </details>
          ))}
        </div>
      )}

      {page.links?.length > 0 && (
        <nav aria-label="Related pages" className="mt-8 flex flex-wrap gap-3">
          {page.links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-surface border border-outline-variant font-label text-label-sm hover:border-deep-charcoal hover:bg-warm-cream transition-colors"
            >
              <span>{link.label}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}
