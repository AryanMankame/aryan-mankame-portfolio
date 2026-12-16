import { profile, RESUME_PUBLISHABLE } from "@/content/profile";

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden width="12" height="12" viewBox="0 0 12 12" fill="none" className={className}>
      <path d="M3.5 8.5 8.5 3.5M4 3.5h4.5V8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const pill =
  "group inline-flex h-11 items-center gap-2 rounded-full px-[18px] text-[15px] font-medium transition-all duration-300";

/** Hero/contact actions: one solid primary, the rest quiet text links. */
export function CtaButtons({ className = "" }: { className?: string }) {
  const ext = { target: "_blank", rel: "noopener noreferrer" } as const;
  return (
    <div className={`flex flex-wrap items-center gap-x-5 gap-y-4 ${className}`}>
      {RESUME_PUBLISHABLE ? (
        <a className={`${pill} bg-ink text-[#0b1120] hover:bg-white`} href={profile.links.resume} target="_blank" rel="noopener">
          Resume <span className="text-[#0b1120]/50">PDF</span>
          <Arrow className="transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
        </a>
      ) : (
        // TODO(aryan): enable once a phone-free resume PDF is in /public.
        <span className={`${pill} cursor-not-allowed bg-ink/15 text-ink/50`} aria-disabled="true" title="Resume coming soon">
          Resume <span className="font-mono text-xs">soon</span>
        </span>
      )}
      <a className={`${pill} bg-teal text-[#04201c] hover:bg-[#2dd4bf]`} href={profile.links.email}>
        Email me
      </a>
      <a className="u-link inline-flex items-center gap-1.5 text-[15px] text-muted hover:text-ink" href={profile.links.github} {...ext}>
        GitHub <Arrow />
      </a>
      <a className="u-link inline-flex items-center gap-1.5 text-[15px] text-muted hover:text-ink" href={profile.links.linkedin} {...ext}>
        LinkedIn <Arrow />
      </a>
    </div>
  );
}
