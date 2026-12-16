import { achievements, education, experience, profile, projects, skills } from "@/content/profile";
import { CtaButtons, Icon } from "./CtaButtons";
import { SkipToggle } from "./SkipToggle";
import { Motion } from "./Motion";

const glance = [
  { value: "30m → <1m", label: "outage recovery @ Deutsche Bank" },
  { value: "100k+/s", label: "records served via DQL" },
  { value: "26s → <3s", label: "JobHunter API latency" },
  { value: "10k / 30k", label: "locations / roads simulated" },
  { value: "200+", label: "weekly npm downloads (Mongo-Bolt)" },
  { value: "60 → 90%", label: "test coverage raised" },
];

const card = "spot print-plain rounded-2xl border border-white/10 bg-navy-2/70 p-6 sm:p-8";

function SectionTitle({ id, kicker, children }: { id: string; kicker: string; children: React.ReactNode }) {
  return (
    <header className="reveal mb-6">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-teal">{kicker}</p>
      <h2 id={id} className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
        {children}
      </h2>
    </header>
  );
}

function Highlight({ text, metric, i = 0 }: { text: string; metric?: string; i?: number }) {
  return (
    <li className="reveal flex gap-4" style={{ "--d": `${i * 60}ms` } as React.CSSProperties}>
      <span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal" />
      <div>
        {metric && (
          <span className="mb-1 inline-block rounded bg-violet/20 px-2 py-0.5 font-mono text-xs text-[#c4b5fd]">
            {metric}
          </span>
        )}
        <p className="leading-relaxed text-muted">{text}</p>
      </div>
    </li>
  );
}

export function SimpleView({ mode }: { mode: "2d" | "3d" }) {
  // JobHunter + Logistics are full-width features; the rest share a 2-col grid.
  const ordered = projects;

  return (
    <div className="relative">
      <Motion />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-teal focus:px-3 focus:py-2 focus:text-navy">
        Skip to content
      </a>

      {/* soft brand glow */}
      <div aria-hidden className="no-print pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(60%_60%_at_20%_0%,rgba(20,184,166,0.18),transparent),radial-gradient(50%_50%_at_90%_10%,rgba(124,58,237,0.18),transparent)]" />

      <nav aria-label="Sections" className="no-print sticky top-0 z-40 border-b border-white/5 bg-navy/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-5 py-2">
        <span aria-hidden className="mr-3 hidden font-mono text-sm font-semibold text-ink md:inline">AM<span className="text-teal">_</span></span>
        <ul className="flex min-w-0 flex-1 gap-5 overflow-x-auto py-1 text-sm text-muted">
          {[["experience", "Experience"], ["projects", "Projects"], ["skills", "Skills"], ["education", "Education"], ["contact", "Contact"]].map(([id, label]) => (
            <li key={id}>
              <a className="nav-link whitespace-nowrap hover:text-ink" href={`#${id}`}>{label}</a>
            </li>
          ))}
        </ul>
        <SkipToggle current={mode} />
        </div>
      </nav>

      <main id="main" className="relative mx-auto max-w-6xl px-5 pb-24">
        {/* HERO */}
        <section aria-labelledby="hero-name" className="grid items-center gap-12 pb-16 pt-14 sm:pt-20 lg:grid-cols-[1.15fr_1fr] lg:pt-28">
          <div>
            <p className="fade-in font-mono text-sm text-teal">
              $ whoami<span aria-hidden className="caret" />
            </p>
            <h1 id="hero-name" className="mt-3 text-4xl font-bold tracking-tight sm:text-6xl">
              <span className="line-mask"><span style={{ "--d": "80ms" } as React.CSSProperties}>{profile.name}</span></span>
            </h1>
            <p className="fade-in mt-3 text-lg text-ink sm:text-xl" style={{ "--d": "250ms" } as React.CSSProperties}>
              {profile.title} · <span className="text-teal">{profile.employer}</span>
              <span className="text-muted"> · {profile.location}</span>
            </p>
            <p className="fade-in mt-6 max-w-xl text-lg leading-relaxed text-muted" style={{ "--d": "380ms" } as React.CSSProperties}>{profile.oneLiner}</p>
            <div className="fade-in" style={{ "--d": "500ms" } as React.CSSProperties}>
              <CtaButtons className="mt-8" />
            </div>
          </div>

          {/* At-a-glance terminal: only facts from content/profile.ts */}
          <div data-decode-group className="spot fade-in print-plain rounded-2xl border border-white/10 bg-[#0b1222] shadow-2xl shadow-teal/5" style={{ "--d": "450ms" } as React.CSSProperties}>
            <div aria-hidden className="flex items-center gap-1.5 border-b border-white/5 px-4 py-3">
              <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
              <span className="ml-3 font-mono text-xs text-muted">impact.log</span>
            </div>
            <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-b-2xl bg-white/5 font-mono">
              {glance.map((g) => (
                <div key={g.label} className="bg-[#0b1222] p-5">
                  <dd className="text-xl text-ink sm:text-2xl">
                    <span aria-hidden data-decode={g.value}>{g.value}</span>
                    <span className="sr-only">{g.value}</span>
                  </dd>
                  <dt className="mt-1 text-xs leading-snug text-muted">{g.label}</dt>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* EXPERIENCE */}
        <section aria-labelledby="experience" className="scroll-mt-20 py-10">
          <SectionTitle id="experience" kicker="01 · Experience">Where I work</SectionTitle>
          <article className={`${card} reveal`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="text-xl font-semibold">
                {experience.role} <span className="text-teal">@ {experience.company}</span>
              </h3>
              <p className="font-mono text-sm text-muted">
                {experience.dates} · {experience.location}
              </p>
            </div>
            <ul className="mt-6 space-y-5">
              {experience.bullets.map((b, i) => (
                <Highlight key={b.text} {...b} i={i} />
              ))}
            </ul>
          </article>
        </section>

        {/* PROJECTS */}
        <section aria-labelledby="projects" className="scroll-mt-20 py-10">
          <SectionTitle id="projects" kicker="02 · Projects">Things I&apos;ve built</SectionTitle>
          <div className="grid gap-5 md:grid-cols-2">
            {ordered.map((p, i) => (
              <article key={p.id} className={`${card} reveal flex flex-col ${i < 2 ? "md:col-span-2" : ""}`} style={{ "--d": `${(i % 2) * 90}ms` } as React.CSSProperties}>
                <h3 className="text-xl font-semibold">{p.name}</h3>
                <p className="mt-1 text-sm text-teal">{p.tagline}</p>
                {p.stats && (
                  <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
                    {p.stats.map((s) => (
                      <div key={s.label}>
                        <dt className="sr-only">{s.label}</dt>
                        <dd className="font-mono text-lg text-ink">{s.value}</dd>
                        <dd aria-hidden className="text-xs text-muted">{s.label}</dd>
                      </div>
                    ))}
                  </dl>
                )}
                <ul className="mt-5 space-y-2 text-muted">
                  {p.description.map((d) => (
                    <li key={d} className="leading-relaxed">{d}</li>
                  ))}
                </ul>
                <ul aria-label="Tech stack" className="mt-5 flex flex-wrap gap-2">
                  {p.stack.map((s) => (
                    <li key={s} className="rounded-md border border-white/10 px-2 py-0.5 font-mono text-xs text-muted">{s}</li>
                  ))}
                </ul>
                {p.links.length > 0 && (
                  <div className="mt-auto flex flex-wrap gap-4 pt-6">
                    {p.links.map((l) => (
                      <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-teal hover:underline">
                        {l.label} <Icon name="external" />
                        <span className="sr-only">({p.name}, opens in new tab)</span>
                      </a>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>

        {/* SKILLS */}
        <section aria-labelledby="skills" className="scroll-mt-20 py-10">
          <SectionTitle id="skills" kicker="03 · Skills">Toolbox</SectionTitle>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {skills.map((g, i) => (
              <div key={g.group} className={`${card} reveal`} style={{ "--d": `${(i % 3) * 80}ms` } as React.CSSProperties}>
                <h3 className="font-mono text-xs uppercase tracking-widest text-teal">{g.group}</h3>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {g.items.map((s) => (
                    <li key={s} className="rounded-md bg-white/5 px-2.5 py-1 text-sm">{s}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* EDUCATION */}
        <section aria-labelledby="education" className="scroll-mt-20 py-10">
          <SectionTitle id="education" kicker="04 · Education & achievements">Background</SectionTitle>
          <div className="grid gap-5 md:grid-cols-2">
            <div className={`${card} reveal`}>
              <h3 className="text-lg font-semibold">{education.degree}</h3>
              <p className="mt-1 text-muted">{education.school} · <span className="font-mono">{education.dates}</span></p>
              <p className="mt-4 font-mono text-2xl text-teal">{education.cgpa}</p>
              <p className="text-xs text-muted">CGPA</p>
            </div>
            <ul className={`${card} reveal space-y-4`} style={{ "--d": "90ms" } as React.CSSProperties}>
              {achievements.map((a) => (
                <li key={a} className="flex gap-3 text-muted">
                  <span aria-hidden className="text-violet">▸</span>
                  {a}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* CONTACT */}
        <section aria-labelledby="contact" className="scroll-mt-20 py-10">
          <div className={`${card} reveal bg-gradient-to-br from-teal/10 to-violet/10`}>
            <SectionTitle id="contact" kicker="05 · Contact">Let&apos;s talk</SectionTitle>
            <p className="max-w-xl text-muted">
              Open to backend, full-stack and data-systems roles. The fastest way to reach me is email:{" "}
              <a className="font-mono text-teal hover:underline" href={profile.links.email}>{profile.links.emailAddress}</a>
            </p>
            <CtaButtons className="mt-6" />
          </div>
        </section>
      </main>

      <footer className="border-t border-white/5 py-8 text-center text-xs text-muted">
        © {new Date().getFullYear()} {profile.name} · {profile.location}
      </footer>
    </div>
  );
}
