import type { ReactNode } from "react";
import { achievements, education, experience, profile, projects, skills, type Project } from "@/content/profile";
import { CHAPTERS } from "@/components/three/chapters";
import { Arrow, CtaButtons } from "./CtaButtons";
import { Metric } from "./Metric";

const shell = "mx-auto w-full max-w-[1240px] px-5 md:px-10";
const ext = { target: "_blank", rel: "noopener noreferrer" } as const;
const byId = (id: Project["id"]) => projects.find((p) => p.id === id)!;
const pad2 = (n: number) => String(n).padStart(2, "0");

/**
 * One scroll chapter = one camera stop. The panel is real HTML in normal flow;
 * the 3D camera reads the section's centre via [data-chapter].
 */
function Chapter({
  n, kicker, title, children, wide = false, tall = false,
}: { n: number; kicker: string; title: ReactNode; children: ReactNode; wide?: boolean; tall?: boolean }) {
  const id = CHAPTERS[n].id;
  return (
    <section
      id={id}
      data-chapter={n}
      aria-labelledby={`h-${id}`}
      className={`relative flex ${tall ? "min-h-[170vh]" : "min-h-[130vh]"} items-end pb-[10vh] pt-[58vh] md:items-center md:py-[22vh]`}
    >
      <div className={shell}>
        <div className={`${wide ? "max-w-[680px]" : "max-w-[500px]"} rounded-[22px] border border-line bg-[#0b1120]/90 p-6 shadow-[0_40px_100px_-30px_rgba(0,0,0,0.7)] md:p-9`}>
          <p className="font-mono text-xs text-faint">
            ({pad2(n)}) <span className="uppercase tracking-[0.16em]">{kicker}</span>
          </p>
          <h2 id={`h-${id}`} className="mt-3 text-[1.9rem] font-semibold leading-[1.1] tracking-[-0.03em] text-ink md:text-[2.2rem]">
            {title}
          </h2>
          {children}
        </div>
      </div>
    </section>
  );
}

function Stats({ p }: { p: Project }) {
  if (!p.stats) return null;
  return (
    <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-4">
      {p.stats.map((s) => (
        <div key={s.label} className="flex flex-col-reverse">
          <dt className="mt-1 text-xs text-faint">{s.label}</dt>
          <dd className="tnum text-[1.4rem] font-semibold leading-none tracking-[-0.03em] text-ink">{s.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function ProjectBody({ p, compact = false }: { p: Project; compact?: boolean }) {
  return (
    <>
      <p className="mt-2 text-muted">{p.tagline}</p>
      <Stats p={p} />
      <div className={`mt-6 space-y-2.5 text-pretty text-[15px] leading-[1.65] text-[#b3bdd0] ${compact ? "" : ""}`}>
        {p.description.map((t) => <p key={t}>{t}</p>)}
      </div>
      <p className="mt-5 font-mono text-[11px] leading-relaxed text-faint">
        <span className="sr-only">Stack: </span>
        {p.stack.join("  /  ")}
      </p>
      {p.links.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-line pt-5">
          {p.links.map((l) => (
            <a key={l.href} href={l.href} {...ext} className="u-link inline-flex items-center gap-1.5 text-sm font-medium text-ink">
              {l.label} <Arrow className="text-teal" />
              <span className="sr-only">({p.name}, opens in new tab)</span>
            </a>
          ))}
        </div>
      )}
    </>
  );
}

export function Chapters() {
  const dql = experience.bullets[1];
  const lab = [byId("ehm"), byId("fittrackme")];

  return (
    <>
      {/* 00 — HERO: everything a recruiter needs, no interaction required */}
      <section id="hero" data-chapter={0} aria-labelledby="hero-name" className="relative flex min-h-[100svh] items-end pb-[12vh] pt-28 md:items-center md:pb-0">
        <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 hidden w-[62%] bg-gradient-to-r from-[#0b1120]/95 via-[#0b1120]/70 to-transparent md:block" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[72%] bg-gradient-to-t from-[#0b1120] via-[#0b1120]/85 to-transparent md:hidden" />
        <div className={`${shell} relative`}>
          <div className="max-w-[640px]">
            <p className="fade-in flex items-start gap-3 text-sm text-muted">
              <span aria-hidden className="live-dot mt-[7px] h-2 w-2 shrink-0 rounded-full bg-teal" />
              <span>
                {profile.title} at <span className="text-ink">{profile.employer}</span>
                <span aria-hidden className="mx-2 text-faint">/</span>
                {profile.location}
              </span>
            </p>
            <h1 id="hero-name" className="mt-6 text-[clamp(3rem,8vw,6.75rem)] font-semibold leading-[0.9] tracking-[-0.05em]">
              <span className="line-mask"><span style={{ "--d": "100ms" } as React.CSSProperties}>Aryan</span></span>
              <span className="line-mask"><span className="text-[#6f7c99]" style={{ "--d": "200ms" } as React.CSSProperties}>Mankame</span></span>
            </h1>
            <p className="fade-in mt-8 max-w-[34rem] text-pretty text-lg leading-[1.5] text-muted md:text-xl" style={{ "--d": "380ms" } as React.CSSProperties}>
              <span className="text-ink">Backend &amp; full-stack engineer</span> at Deutsche Bank, building fast, reliable data systems and AI automation that developers actually use.
            </p>
            <div className="fade-in mt-9" style={{ "--d": "500ms" } as React.CSSProperties}>
              <CtaButtons />
            </div>
            <p className="fade-in mt-14 hidden items-center gap-3 font-mono text-xs text-faint md:flex" style={{ "--d": "800ms" } as React.CSSProperties}>
              <span aria-hidden className="inline-block h-8 w-px bg-gradient-to-b from-transparent to-teal" />
              Scroll to fly through the city
            </p>
          </div>
        </div>
      </section>

      {/* 01 — BANK TOWER */}
      <Chapter n={1} kicker="Experience" title={experience.company} wide>
        <p className="mt-2 text-muted">
          {experience.role} <span className="text-faint">·</span> <span className="tnum">{experience.dates}</span> <span className="text-faint">·</span> {experience.location}
        </p>
        <ol className="mt-6 border-t border-line">
          {experience.bullets.map((b) => (
            <li key={b.text} className="grid gap-3 border-b border-line py-5 sm:grid-cols-[9.5rem_1fr] sm:gap-6">
              <div>{b.metric && <Metric value={b.metric} size="sm" />}</div>
              <p className="text-pretty text-[15px] leading-[1.6] text-[#b3bdd0]">{b.text}</p>
            </li>
          ))}
        </ol>
      </Chapter>

      {/* 02 — QUERY ENGINE */}
      <Chapter n={2} kicker="Deutsche Bank · DQL" title="The Query Engine">
        <div className="mt-6">{dql.metric && <Metric value={dql.metric} />}</div>
        <p className="mt-5 text-pretty text-[15px] leading-[1.65] text-[#b3bdd0]">{dql.text}</p>
        <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t border-line pt-5 text-sm">
          <dt className="text-faint">Sources</dt>
          <dd className="text-ink">HDFS / Oracle / PostgreSQL</dd>
          <dt className="text-faint">Related</dt>
          <dd className="text-ink">{["SQL", "Oracle", "PostgreSQL"].filter((s) => skills.some((g) => g.items.includes(s))).join(" / ")}</dd>
        </dl>
      </Chapter>

      {/* 03 — JOBHUNTER FACTORY */}
      <Chapter n={3} kicker="Project" title={byId("jobhunter").name}>
        <ProjectBody p={byId("jobhunter")} />
      </Chapter>

      {/* 04 — LOGISTICS (interactive in Phase 5) */}
      <Chapter n={4} kicker="Project · interactive" title={byId("logistics").name} tall>
        <ProjectBody p={byId("logistics")} />
        {/* TODO(phase-5): live Dijkstra playground HUD wired to lib/graph */}
        <div className="mt-6 rounded-xl border border-dashed border-line p-4">
          <p className="text-sm text-muted">Pick two intersections on the map to run a real Dijkstra in your browser.</p>
          <dl className="tnum mt-3 grid grid-cols-3 gap-2 font-mono text-xs text-faint">
            <div><dt>nodes visited</dt><dd className="text-ink">—</dd></div>
            <div><dt>path cost</dt><dd className="text-ink">—</dd></div>
            <div><dt>time</dt><dd className="text-ink">— ms</dd></div>
          </dl>
        </div>
      </Chapter>

      {/* 05 — MONGO-BOLT */}
      <Chapter n={5} kicker="Open source" title={byId("mongobolt").name}>
        <ProjectBody p={byId("mongobolt")} />
      </Chapter>

      {/* 06 — LAB ROW */}
      <Chapter n={6} kicker="Projects" title="Lab Row" wide>
        <div className="mt-6 grid gap-8 sm:grid-cols-2 sm:gap-6">
          {lab.map((p) => (
            <article key={p.id} className="border-t border-line pt-5">
              <h3 className="text-xl font-semibold tracking-tight text-ink">{p.name}</h3>
              <ProjectBody p={p} compact />
            </article>
          ))}
        </div>
      </Chapter>

      {/* 07 — SKYLINE + CONTACT */}
      <Chapter n={7} kicker="Overview" title="Skills, background & contact" wide>
        <div className="mt-7 grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3">
          {skills.map((g) => (
            <div key={g.group}>
              <h3 className="border-b border-line pb-2 font-mono text-[11px] text-faint">{g.group}</h3>
              <ul className="mt-3 space-y-1 text-sm text-ink/90">
                {g.items.map((s) => <li key={s}>{s}</li>)}
              </ul>
            </div>
          ))}
        </div>
        <dl className="mt-8 border-t border-line text-sm">
          <div className="flex flex-wrap justify-between gap-2 border-b border-line py-3">
            <dt className="text-ink">{education.degree} <span className="text-muted">— {education.school}</span></dt>
            <dd className="tnum text-faint">{education.dates} · CGPA <span className="text-ink">{education.cgpa}</span></dd>
          </div>
          {achievements.map((a) => (
            <div key={a} className="border-b border-line py-3 text-muted">{a}</div>
          ))}
        </dl>
        <a href={profile.links.email} className="group mt-8 inline-flex items-center gap-2 break-all text-[clamp(1.3rem,3.2vw,2.1rem)] font-semibold tracking-[-0.03em] text-ink">
          <span className="u-link">{profile.links.emailAddress}</span>
          <Arrow className="h-4 w-4 shrink-0 text-teal" />
        </a>
        <CtaButtons className="mt-6" />
      </Chapter>

      <footer className={`${shell} relative flex flex-wrap justify-between gap-4 pb-10 pt-4 font-mono text-xs text-faint`}>
        <span>© {new Date().getFullYear()} {profile.name}</span>
        <span>{profile.location}</span>
      </footer>
    </>
  );
}
