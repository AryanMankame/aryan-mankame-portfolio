import type { CSSProperties, ReactNode } from "react";
import { achievements, education, experience, profile, projects, skills } from "@/content/profile";
import { Arrow, CtaButtons } from "./CtaButtons";
import { Motion } from "./Motion";
import { SkipToggle } from "./SkipToggle";

const d = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;
const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

/** Headline numbers. Every value is taken verbatim from content/profile.ts. */
const headline = [
  { value: "30m → <1m", label: "Outage recovery", ctx: "Deutsche Bank" },
  { value: "100k+/s", label: "Records served via DQL", ctx: "Deutsche Bank" },
  { value: "26s → <3s", label: "API latency", ctx: "JobHunter" },
  { value: "200+", label: "Weekly npm downloads", ctx: "Mongo-Bolt" },
];

const NAV = [
  ["experience", "Experience"],
  ["projects", "Work"],
  ["skills", "Skills"],
  ["education", "Background"],
  ["contact", "Contact"],
] as const;

/**
 * "30 min → <1 min"  →  caption "was 30 min", big "<1" + small "min".
 * "100k+ records/sec" →  big "100k+" + small "records/sec".
 * Non-numeric metrics ("all services") render as a quiet label.
 */
function Metric({ value }: { value: string }) {
  const [a, b] = value.split("→").map((x) => x.trim());
  const now = b ?? a;
  const m = now.match(/^([~<>]?[\d.,]+(?:[–-][\d.,]+)?[k%+]*\+?)\s*(.*)$/);
  return (
    <div className="tnum">
      {b && <p className="mb-2 text-[13px] text-faint">was {a}</p>}
      {m ? (
        <p className="flex items-baseline gap-2 whitespace-nowrap">
          <span className="text-[2.1rem] font-semibold leading-none tracking-[-0.04em] text-ink">{m[1]}</span>
          {m[2] && <span className="text-sm text-muted">{m[2]}</span>}
        </p>
      ) : (
        <p className="text-lg font-medium leading-tight tracking-tight text-ink">{now}</p>
      )}
    </div>
  );
}

const shell = "mx-auto w-full max-w-[1240px] px-6 md:px-10";

/** Editorial section: sticky index label on the left, content on the right. */
function Section({ id, index, label, children }: { id: string; index: string; label: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className={`${shell} reveal scroll-mt-24 py-20 md:py-28`}>
      <div className="rule mb-10 h-px bg-line md:mb-14" />
      <div className="grid gap-10 md:grid-cols-12 md:gap-8">
        <header className="md:col-span-3">
          <div className="md:sticky md:top-28">
            <p className="font-mono text-xs text-faint">({index})</p>
            <h2 id={id} className="mt-2 text-sm font-medium uppercase tracking-[0.18em] text-ink">
              {label}
            </h2>
          </div>
        </header>
        <div className="md:col-span-9">{children}</div>
      </div>
    </section>
  );
}

export function SimpleView({ mode }: { mode: "2d" | "3d" }) {
  return (
    <div className="relative overflow-x-clip">
      <Motion />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded focus:bg-ink focus:px-3 focus:py-2 focus:text-[#0b1120]">
        Skip to content
      </a>

      {/* One restrained light source, not blobs */}
      <div aria-hidden className="no-print pointer-events-none absolute left-1/2 top-[-420px] h-[760px] w-[1200px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(20,184,166,0.10),rgba(124,58,237,0.05)_55%,transparent)]" />

      {/* NAV */}
      <nav aria-label="Primary" className="no-print sticky top-0 z-50 border-b border-transparent bg-[#0b1120]/75 backdrop-blur-xl [@supports(backdrop-filter:blur(0))]:bg-[#0b1120]/60">
        <div className={`${shell} flex h-16 items-center justify-between gap-6`}>
          <a href="#main" className="text-[15px] font-semibold tracking-tight text-ink">
            Aryan Mankame
          </a>
          <ul className="hidden items-center gap-8 text-sm text-muted md:flex">
            {NAV.map(([id, label]) => (
              <li key={id}>
                <a className="nav-link hover:text-ink" href={`#${id}`}>{label}</a>
              </li>
            ))}
          </ul>
          <SkipToggle current={mode} />
        </div>
      </nav>

      <main id="main">
        {/* HERO */}
        <section aria-labelledby="hero-name" className={`${shell} relative flex min-h-[calc(100svh-4rem)] flex-col justify-center pb-16 pt-16 md:pt-10`}>
          <p className="fade-in flex items-start gap-3 text-sm text-muted" style={d(0)}>
            <span aria-hidden className="live-dot mt-[7px] h-2 w-2 shrink-0 rounded-full bg-teal" />
            <span>
              {profile.title} at <span className="text-ink">{profile.employer}</span>
              <span aria-hidden className="mx-2 text-faint">/</span>
              {profile.location}
            </span>
          </p>

          <h1 id="hero-name" className="mt-8 text-[clamp(3.4rem,11vw,9.5rem)] font-semibold leading-[0.88] tracking-[-0.055em]">
            <span className="line-mask"><span style={d(120)}>Aryan</span></span>
            <span className="line-mask"><span className="text-[#6f7c99]" style={d(220)}>Mankame</span></span>
          </h1>

          <div className="mt-12 grid gap-10 md:grid-cols-12 md:items-end">
            <p className="fade-in text-pretty text-xl leading-[1.45] text-muted md:col-span-7 md:text-[1.6rem]" style={d(420)}>
              <span className="text-ink">Backend &amp; full-stack engineer</span> at Deutsche Bank, building fast, reliable data systems and AI automation that developers actually use.
            </p>
            <div className="fade-in md:col-span-5 md:flex md:justify-end" style={d(540)}>
              <CtaButtons className="md:justify-end" />
            </div>
          </div>

          {/* Headline numbers */}
          <dl data-decode-group className="fade-in mt-20 grid grid-cols-2 gap-px overflow-hidden border-y border-line bg-line md:grid-cols-4" style={d(680)}>
            {headline.map((h) => (
              <div key={h.label} className="bg-[#0b1120] py-6 pr-4 [&:nth-child(even)]:pl-5 md:pl-6 md:first:pl-0">
                <dt className="text-xs text-muted">
                  {h.label}
                  <span className="text-faint"> · {h.ctx}</span>
                </dt>
                <dd className="tnum mt-3 font-mono text-2xl tracking-tight text-ink md:text-[1.75rem]">
                  <span aria-hidden data-decode={h.value}>{h.value}</span>
                  <span className="sr-only">{h.value}</span>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* EXPERIENCE */}
        <Section id="experience" index="01" label="Experience">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
            <div>
              <h3 className="text-4xl font-semibold tracking-[-0.035em] md:text-5xl">{experience.company}</h3>
              <p className="mt-3 text-lg text-muted">{experience.role}</p>
            </div>
            <p className="text-sm text-muted">
              <span className="tnum">{experience.dates}</span> <span className="text-faint">·</span> {experience.location}
            </p>
          </div>

          <ol className="mt-12 border-t border-line">
            {experience.bullets.map((b, i) => (
              <li key={b.text} className="reveal grid gap-4 border-b border-line py-8 md:grid-cols-[15rem_1fr] md:gap-10" style={d(i * 50)}>
                <div className="md:pt-0.5">{b.metric && <Metric value={b.metric} />}</div>
                <p className="max-w-[62ch] text-pretty text-[17px] leading-[1.7] text-[#b3bdd0]">{b.text}</p>
              </li>
            ))}
          </ol>
        </Section>

        {/* PROJECTS */}
        <Section id="projects" index="02" label="Selected work">
          <ol className="border-t border-line">
            {projects.map((p, i) => (
              <li key={p.id} className="row-hover reveal border-b border-line py-10 md:py-12" style={d(60)}>
                <article className="grid gap-6 md:grid-cols-12 md:gap-8">
                  <div className="md:col-span-5">
                    <p className="font-mono text-xs text-faint">{String(i + 1).padStart(2, "0")}</p>
                    <h3 className="mt-3 text-3xl font-semibold tracking-[-0.03em] text-ink md:text-[2.15rem] md:leading-[1.1]">{p.name}</h3>
                    <p className="mt-2 text-muted">{p.tagline}</p>
                    {p.links.length > 0 && (
                      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
                        {p.links.map((l) => (
                          <a key={l.href} href={l.href} {...ext} className="u-link inline-flex items-center gap-1.5 text-sm font-medium text-ink">
                            {l.label} <Arrow className="text-teal" />
                            <span className="sr-only">({p.name}, opens in new tab)</span>
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="md:col-span-7">
                    {p.stats && (
                      <dl className="flex flex-wrap gap-x-10 gap-y-4">
                        {p.stats.map((s) => (
                          <div key={s.label} className="flex flex-col-reverse">
                            <dt className="mt-1 text-xs text-faint">{s.label}</dt>
                            <dd className="tnum font-mono text-xl text-ink">{s.value}</dd>
                          </div>
                        ))}
                      </dl>
                    )}
                    <div className="mt-6 space-y-3 text-pretty leading-relaxed text-muted">
                      {p.description.map((t) => (
                        <p key={t}>{t}</p>
                      ))}
                    </div>
                    <p className="mt-6 font-mono text-xs leading-relaxed text-faint">
                      <span className="sr-only">Stack: </span>
                      {p.stack.join("  /  ")}
                    </p>
                  </div>
                </article>
              </li>
            ))}
          </ol>
        </Section>

        {/* SKILLS */}
        <Section id="skills" index="03" label="Skills">
          <div className="grid grid-cols-2 gap-x-8 gap-y-12 sm:grid-cols-3 lg:grid-cols-5">
            {skills.map((g, i) => (
              <div key={g.group} className="reveal" style={d(i * 60)}>
                <h3 className="border-b border-line pb-3 font-mono text-xs text-faint">{g.group}</h3>
                <ul className="mt-4 space-y-2 text-[15px] text-ink/90">
                  {g.items.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </Section>

        {/* EDUCATION & ACHIEVEMENTS */}
        <Section id="education" index="04" label="Background">
          <dl className="border-t border-line">
            <div className="grid gap-2 border-b border-line py-6 md:grid-cols-[1fr_auto] md:items-baseline md:gap-8">
              <dt>
                <span className="text-xl font-medium tracking-tight text-ink">{education.degree}</span>
                <span className="text-muted"> — {education.school}</span>
              </dt>
              <dd className="tnum font-mono text-sm text-faint">
                {education.dates} · CGPA <span className="text-ink">{education.cgpa}</span>
              </dd>
            </div>
            {achievements.map((a) => {
              const [head, ...tail] = a.split(/:\s|,\s/);
              return (
                <div key={a} className="grid gap-2 border-b border-line py-6 md:grid-cols-[1fr_auto] md:items-baseline md:gap-8">
                  <dt className="text-lg text-ink">{head}</dt>
                  <dd className="text-muted md:text-right">{tail.join(", ")}</dd>
                </div>
              );
            })}
          </dl>
        </Section>

        {/* CONTACT */}
        <section aria-labelledby="contact" className={`${shell} reveal scroll-mt-24 pb-16 pt-20 md:pt-28`}>
          <div className="spot overflow-hidden rounded-[28px] border border-line bg-white/[0.02] px-6 py-16 md:px-14 md:py-24">
            <p className="font-mono text-xs text-faint">(05)</p>
            <h2 id="contact" className="mt-2 text-sm font-medium uppercase tracking-[0.18em]">Contact</h2>
            <p className="mt-10 max-w-2xl text-2xl leading-snug text-muted md:text-3xl">
              Have a role, a project or a question? Email is the fastest way to reach me.
            </p>
            <a href={profile.links.email} className="group mt-8 inline-flex items-center gap-3 break-all text-[clamp(1.6rem,5.2vw,4.25rem)] font-semibold leading-none tracking-[-0.04em] text-ink">
              <span className="u-link">{profile.links.emailAddress}</span>
              <Arrow className="h-[0.5em] w-[0.5em] shrink-0 text-teal transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1" />
            </a>
            <CtaButtons className="mt-12" />
          </div>
        </section>
      </main>

      <footer className={`${shell} flex flex-wrap items-center justify-between gap-4 pb-10 pt-6 font-mono text-xs text-faint`}>
        <span>© {new Date().getFullYear()} {profile.name}</span>
        <span>{profile.location}</span>
      </footer>
    </div>
  );
}
