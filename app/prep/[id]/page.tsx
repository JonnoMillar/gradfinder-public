/**
 * `/prep/[id]` — one role's assessment prep hub (Jonno 2026-11-04: "see that I have a HireVue and not have to leave
 * Gradfinder ... still be adequately prepared"). Tabs are URL state (`?tab=`), so back works and no JS is needed to
 * read. Content comes from `profile/prep/<id>.json` (lib/prep.ts): the employer's own words and published write-ups,
 * labelled third-party reports, and his confirmed stories. Every section is optional; a tab shows only with content
 * (no numerical/behavioural-test tabs since 2026-11-24). Interactive part: the HireVue practice deck (timer).
 * Styles: `.pp-*` in globals.css. Nothing here writes.
 */
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageSlide } from "@/components/PageSlide";
import { Logo } from "@/components/primitives";
import { HireVueDeck } from "@/components/prep/HireVueDeck";
import { PrepGate } from "@/components/prep/PrepGate";
import { IconExternal } from "@/lib/ui/icons";
import { APPLICATION_STATUS_LABEL, daysUntil, fmtDate } from "@/lib/ui/format";
import { prepFor, type Fact, type PrepFile } from "@/lib/prep";

export const dynamic = "force-dynamic";

/** A tab shows only when its section has content: a values-only role gets Values, not five empty tabs. */
const TABS = [
  ["start", "Start here", (p: PrepFile) => !!p.start],
  ["values", "Values", (p: PrepFile) => p.values.length > 0],
  ["hirevue", "HireVue", (p: PrepFile) => !!p.hirevue],
  ["sources", "Sources", (p: PrepFile) => p.sources.length > 0],
] as const;
type Tab = (typeof TABS)[number][0];

/** How a fact is sourced, in words and in the tag's shape (solid, dashed, plain): never colour alone. */
const kindLabel = (company: string) =>
  ({ sky: `${company} says`, reported: `Third party, not ${company}`, technique: "General technique" }) as const;

function Facts({ facts, company }: { facts: Fact[]; company: string }) {
  const KIND = kindLabel(company);
  return (
    <ul className="pp-facts">
      {facts.map((f) => (
        <li key={f.text}>
          <span className="pp-kind" data-k={f.kind}>{KIND[f.kind]}</span>
          <span>{f.text}</span>
          {f.url ? <a href={f.url} target="_blank" rel="noreferrer" aria-label="Open source"><IconExternal /></a> : null}
        </li>
      ))}
    </ul>
  );
}

const List = ({ items }: { items: string[] }) => <ul className="pp-list">{items.map((t) => <li key={t}>{t}</li>)}</ul>;
/** First three items, the rest behind a "more" toggle: keeps a long list from burying the page. */
const Capped = ({ items, n = 3 }: { items: string[]; n?: number }) => (
  <>
    <List items={items.slice(0, n)} />
    {items.length > n ? (
      <details className="pp-more"><summary>{items.length - n} more</summary><List items={items.slice(n)} /></details>
    ) : null}
  </>
);
const Sec = ({ h, children }: { h: string; children: React.ReactNode }) => (
  <section className="pp-sec"><h2>{h}</h2>{children}</section>
);

export default async function PrepPage({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const jobId = Number(id);
  if (!Number.isInteger(jobId)) notFound();
  const found = prepFor(jobId);
  if (!found) notFound();
  if ("error" in found) {
    return <PageSlide><main className="wrap ff pp"><h1>Prep file is invalid</h1><p className="pp-sum">{found.error}</p></main></PageSlide>;
  }
  const { prep, role } = found;
  const sp = await searchParams;
  const shown = TABS.filter(([, , has]) => has(prep));
  const tab: Tab | null = shown.find(([k]) => k === sp.tab)?.[0] ?? shown[0]?.[0] ?? null;
  const d = daysUntil(role.due);

  return (
    <PageSlide>
      <main className="wrap ff pp">
        <nav className="pp-crumb" aria-label="Breadcrumb">
          <Link href="/prep" transitionTypes={["nav-back"]}>Prep</Link><span aria-hidden="true">/</span><span>{role.company}</span>
        </nav>
        <header className="pp-hero">
          <Logo company={{ name: role.company, logoUrl: role.logoUrl, domain: role.domain }} size={56} />
          <div>
            <h1>{role.company} prep</h1>
            <p className="pp-sum">{role.title}</p>
          </div>
          <dl className="pp-now">
            <div><dt>Stage</dt><dd>{APPLICATION_STATUS_LABEL[role.status ?? ""] ?? role.status ?? "Not tracked"}</dd></div>
            {role.due ? (
              <div>
                <dt>{role.dueText?.replace(/\s*\(.*$/, "") ?? "Due"}</dt>
                <dd>{fmtDate(role.due)}{d != null ? ` · ${d < 0 ? `${-d}d overdue` : d === 0 ? "today" : `${d}d left`}` : ""}</dd>
              </div>
            ) : null}
            <div><dt>Role page</dt><dd><Link href={`/jobs/${role.jobId}`}>Open</Link></dd></div>
          </dl>
        </header>

        <nav className="pp-tabs" aria-label="Prep sections">
          {shown.map(([k, label]) => (
            <Link key={k} href={`/prep/${jobId}?tab=${k}`} replace scroll={false} aria-current={tab === k ? "page" : undefined}>{label}</Link>
          ))}
        </nav>

        {tab === "start" && prep.start ? (
          <>
            {prep.headline ? <p className="pp-lede">{prep.headline}</p> : null}
            <Sec h="In this order">
              <ol className="pp-steps">
                {prep.start.steps.map((s) => (
                  <li key={s.title}><b>{s.title}</b><em>{s.when}</em><span>{s.note}</span></li>
                ))}
              </ol>
            </Sec>
            {prep.start.rules.length ? <Sec h="Ground rules"><List items={prep.start.rules} /></Sec> : null}
            {prep.start.unknowns.length ? <Sec h="Not known yet"><List items={prep.start.unknowns} /></Sec> : null}
          </>
        ) : null}

        {tab === "values" ? (
          <>
            {prep.valuesIntro ? <p className="pp-lede">{prep.valuesIntro}</p> : null}
            <div className="pp-values">
              {prep.values.map((v) => (
                <article key={v.name} className="pp-value">
                  <h2>{v.name}</h2>
                  <blockquote>{v.says}</blockquote>
                  {v.meaning ? <p className="pp-mean">{v.meaning}</p> : null}
                  {v.evidence.length ? <><h3>Your evidence</h3><List items={v.evidence} /></> : null}
                  {v.wording.length ? <p className="pp-words"><b>Words to echo:</b> {v.wording.join(" · ")}</p> : null}
                </article>
              ))}
            </div>
            {prep.programmeSkills.length ? <Sec h="What this programme asks for"><List items={prep.programmeSkills} /></Sec> : null}
          </>
        ) : null}

        {tab === "hirevue" && prep.hirevue ? (
          <>
            {prep.gate ? <PrepGate jobId={jobId} gate={prep.gate} /> : null}
            <div className="pp-trio">
              <section className="pp-card"><h2>Set up</h2><Capped items={prep.hirevue.setup} /></section>
              <section className="pp-card"><h2>Your method</h2><Capped items={prep.hirevue.method} /></section>
              <section className="pp-card" data-t="warn"><h2>Watch out for</h2><Capped items={prep.hirevue.pitfalls} /></section>
            </div>
            <Sec h="Practise: likely questions"><HireVueDeck questions={prep.hirevue.questions} /></Sec>
            <Sec h="What we know about the interview">
              <Facts facts={prep.hirevue.facts.slice(0, 3)} company={role.company} />
              {prep.hirevue.facts.length > 3 ? (
                <details className="pp-more">
                  <summary>{prep.hirevue.facts.length - 3} more facts</summary>
                  <Facts facts={prep.hirevue.facts.slice(3)} company={role.company} />
                </details>
              ) : null}
            </Sec>
          </>
        ) : null}

        {tab === "sources" ? (
          <Sec h="Where this came from">
            <ul className="pp-list">
              {prep.sources.map((s) => (
                <li key={s.label}>{s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.label}</a> : s.label}</li>
              ))}
            </ul>
            <p className="pp-note">Updated {fmtDate(prep.updated)}. Tags say who said it: {role.company}, a third party, or general technique. Stories come from your store and are labelled in /kit. Missing something? Ask a Claude session to update <code>profile/prep/{jobId}.json</code>.</p>
          </Sec>
        ) : null}
      </main>
    </PageSlide>
  );
}
