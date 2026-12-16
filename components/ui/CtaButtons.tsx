import { profile, RESUME_PUBLISHABLE } from "@/content/profile";

const base =
  "inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors print-plain";
const ghost = `${base} border border-white/15 bg-white/5 text-ink hover:border-teal/60 hover:bg-teal/10`;
const primary = `${base} bg-teal text-navy hover:bg-teal/90`;

export function Icon({ name }: { name: "file" | "github" | "linkedin" | "mail" | "external" }) {
  const p = { width: 16, height: 16, viewBox: "0 0 24 24", "aria-hidden": true, fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (name) {
    case "file":
      return (<svg {...p}><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h6" /></svg>);
    case "github":
      return (<svg {...p}><path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" /></svg>);
    case "linkedin":
      return (<svg {...p}><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2z" /><circle cx="4" cy="4" r="2" /></svg>);
    case "mail":
      return (<svg {...p}><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-10 6L2 7" /></svg>);
    case "external":
      return (<svg {...p} width={13} height={13}><path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /></svg>);
  }
}

export function CtaButtons({ className = "" }: { className?: string }) {
  return (
    <div className={`flex flex-wrap gap-3 ${className}`}>
      {RESUME_PUBLISHABLE ? (
        <a className={primary} href={profile.links.resume} target="_blank" rel="noopener">
          <Icon name="file" /> Resume (PDF)
        </a>
      ) : (
        // TODO(aryan): enable once a phone-free resume PDF is in /public.
        <span className={`${primary} cursor-not-allowed opacity-60`} aria-disabled="true" title="Resume coming soon">
          <Icon name="file" /> Resume (PDF)
        </span>
      )}
      <a className={ghost} href={profile.links.github} target="_blank" rel="noopener noreferrer">
        <Icon name="github" /> GitHub
      </a>
      <a className={ghost} href={profile.links.linkedin} target="_blank" rel="noopener noreferrer">
        <Icon name="linkedin" /> LinkedIn
      </a>
      <a className={ghost} href={profile.links.email}>
        <Icon name="mail" /> Email
      </a>
    </div>
  );
}
