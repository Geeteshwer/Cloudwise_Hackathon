import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Cloud,
  Layers,
  ShieldCheck,
} from "lucide-react";
import {
  DEPLOYMENT_DECISION_RULES,
  DEPLOYMENT_MODEL_CATALOG,
  SERVICE_DECISION_RULES,
  SERVICE_MODEL_CATALOG,
  WORKED_EXAMPLES,
} from "@/lib/recommendation/rules";
import { generateCloudRecommendation } from "@/lib/recommendation/recommendation-engine";
import type {
  DeploymentModelId,
  ServiceModelId,
} from "@/types/recommendation";

export const metadata: Metadata = {
  title: "How We Decide — CloudWise",
  description:
    "Beginner-friendly documentation of every deterministic rule used by the CloudWise recommendation engine.",
};

const SERVICE_ORDER: readonly ServiceModelId[] = ["IaaS", "PaaS", "SaaS"];
const DEPLOYMENT_ORDER: readonly DeploymentModelId[] = [
  "Public Cloud",
  "Private Cloud",
  "Hybrid Cloud",
  "Community Cloud",
];

/**
 * Transparent documentation of the Phase 3 rule-based engine.
 * Notice that all rules, model descriptions, and example outputs are imported
 * from src/lib/recommendation/ and computed live — never hardcoded here.
 */
export default function HowWeDecidePage() {
  return (
    <div className="space-y-8">
      {/* Intro */}
      <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-accent-soft px-3 py-1 text-xs font-medium text-accent-text">
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          Phase 3 · Transparent Rule Engine
        </div>
        <h2 className="mt-4 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          How CloudWise Makes Recommendations
        </h2>
        <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-muted sm:text-base">
          CloudWise never guesses or uses a hidden black box. Every
          recommendation comes from deterministic, priority-ordered rules written
          in TypeScript. Given the exact same workload inputs, the engine always
          returns the exact same service model, deployment model, assumptions,
          and conflict notices.
        </p>

        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/estimator"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            Try the Estimator
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-surface-subtle"
          >
            View ABES Rate Card
          </Link>
        </div>
      </section>

      {/* Service models explained */}
      <section aria-labelledby="service-models-heading" className="space-y-4">
        <div className="flex items-center gap-2.5">
          <Layers className="h-5 w-5 text-accent-text" aria-hidden="true" />
          <div>
            <h2
              id="service-models-heading"
              className="text-lg font-semibold text-foreground"
            >
              1. Cloud Service Models (IaaS, PaaS, SaaS)
            </h2>
            <p className="text-xs text-muted">
              Think of service models as a spectrum of responsibility — from
              managing servers yourself (IaaS) to using finished software (SaaS).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {SERVICE_ORDER.map((id) => {
            const model = SERVICE_MODEL_CATALOG[id];
            return (
              <article
                key={id}
                className="flex flex-col rounded-xl border border-border bg-surface p-5"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-lg font-semibold text-foreground">
                    {model.id}
                  </h3>
                  <span className="text-[11px] font-medium text-accent-text">
                    {model.fullName}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  {model.tagline}
                </p>

                <dl className="mt-4 space-y-2.5 rounded-lg border border-border bg-surface-subtle p-3 text-xs">
                  <div>
                    <dt className="font-semibold text-foreground">
                      You manage
                    </dt>
                    <dd className="mt-0.5 text-muted">{model.userManages}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-foreground">
                      Cloud provider manages
                    </dt>
                    <dd className="mt-0.5 text-muted">
                      {model.providerManages}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-foreground">
                      ABES rate card option
                    </dt>
                    <dd className="mt-0.5 font-mono text-[11px] text-accent-text">
                      {model.abesRateCardLink}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                    Best for
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-foreground">
                    {model.bestFor.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span
                          className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Service model decision rules table */}
      <section
        aria-labelledby="service-rules-heading"
        className="overflow-hidden rounded-xl border border-border bg-surface"
      >
        <div className="border-b border-border px-5 py-4">
          <h2
            id="service-rules-heading"
            className="text-sm font-semibold text-foreground"
          >
            Service Model Decision Rules (Evaluated Top to Bottom)
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            The first matching rule wins. When inputs conflict, higher-priority
            technical constraints override preferences and the conflict is
            displayed clearly.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-subtle text-xs font-medium uppercase tracking-wider text-muted">
                <th scope="col" className="px-5 py-3">
                  Rule
                </th>
                <th scope="col" className="px-5 py-3">
                  Priority
                </th>
                <th scope="col" className="px-5 py-3">
                  Condition
                </th>
                <th scope="col" className="px-5 py-3">
                  Result
                </th>
                <th scope="col" className="px-5 py-3">
                  Why this rule exists
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {SERVICE_DECISION_RULES.map((rule) => (
                <tr key={rule.id}>
                  <th
                    scope="row"
                    className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-semibold text-accent-text"
                  >
                    {rule.id}
                  </th>
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-muted">
                    #{rule.priority}
                  </td>
                  <td className="px-5 py-3.5 text-xs font-medium text-foreground">
                    {rule.conditionSummary}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <span className="inline-flex rounded-md bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent-text">
                      {rule.targetModel}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs leading-relaxed text-muted">
                    {rule.rationale}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Deployment models explained */}
      <section aria-labelledby="deployment-models-heading" className="space-y-4">
        <div className="flex items-center gap-2.5">
          <Cloud className="h-5 w-5 text-accent-text" aria-hidden="true" />
          <div>
            <h2
              id="deployment-models-heading"
              className="text-lg font-semibold text-foreground"
            >
              2. Cloud Deployment Models
            </h2>
            <p className="text-xs text-muted">
              Deployment models answer <em>where</em> the cloud infrastructure
              lives and <em>who</em> shares it.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {DEPLOYMENT_ORDER.map((id) => {
            const model = DEPLOYMENT_MODEL_CATALOG[id];
            return (
              <article
                key={id}
                className="rounded-xl border border-border bg-surface p-5"
              >
                <h3 className="text-base font-semibold text-foreground">
                  {model.id}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">
                  {model.tagline}
                </p>

                <dl className="mt-3.5 grid grid-cols-1 gap-2 rounded-lg border border-border bg-surface-subtle p-3 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="font-semibold text-foreground">Ownership</dt>
                    <dd className="mt-0.5 text-muted">{model.ownership}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-foreground">Isolation</dt>
                    <dd className="mt-0.5 text-muted">{model.isolation}</dd>
                  </div>
                </dl>

                <ul className="mt-3.5 space-y-1 text-xs text-foreground">
                  {model.bestFor.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </section>

      {/* Deployment model decision rules table */}
      <section
        aria-labelledby="deployment-rules-heading"
        className="overflow-hidden rounded-xl border border-border bg-surface"
      >
        <div className="border-b border-border px-5 py-4">
          <h2
            id="deployment-rules-heading"
            className="text-sm font-semibold text-foreground"
          >
            Deployment Model Decision Rules (Evaluated Top to Bottom)
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Every recommendation also records the assumptions behind the choice
            and checks for cross-model tensions (such as SaaS + Private Cloud).
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-surface-subtle text-xs font-medium uppercase tracking-wider text-muted">
                <th scope="col" className="px-5 py-3">
                  Rule
                </th>
                <th scope="col" className="px-5 py-3">
                  Priority
                </th>
                <th scope="col" className="px-5 py-3">
                  Condition
                </th>
                <th scope="col" className="px-5 py-3">
                  Result
                </th>
                <th scope="col" className="px-5 py-3">
                  Why this rule exists
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {DEPLOYMENT_DECISION_RULES.map((rule) => (
                <tr key={rule.id}>
                  <th
                    scope="row"
                    className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-semibold text-accent-text"
                  >
                    {rule.id}
                  </th>
                  <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-muted">
                    #{rule.priority}
                  </td>
                  <td className="px-5 py-3.5 text-xs font-medium text-foreground">
                    {rule.conditionSummary}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3.5">
                    <span className="inline-flex rounded-md bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent-text">
                      {rule.targetModel}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs leading-relaxed text-muted">
                    {rule.rationale}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Live Worked Examples computed by the real engine */}
      <section aria-labelledby="worked-examples-heading" className="space-y-4">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="h-5 w-5 text-success" aria-hidden="true" />
          <div>
            <h2
              id="worked-examples-heading"
              className="text-lg font-semibold text-foreground"
            >
              3. Worked Example Scenarios (Computed Live)
            </h2>
            <p className="text-xs text-muted">
              These cards call{" "}
              <code className="font-mono text-foreground">
                generateCloudRecommendation()
              </code>{" "}
              directly — demonstrating real engine outputs rather than static
              text.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {WORKED_EXAMPLES.map((example) => {
            const result = generateCloudRecommendation(example.input);
            if (!result.ok) return null;

            const conflictCount =
              result.serviceModel.conflicts.length +
              result.deploymentModel.conflicts.length +
              result.crossModelNotes.length;

            return (
              <article
                key={example.id}
                className="flex flex-col rounded-xl border border-border bg-surface p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      {example.label}
                    </h3>
                    <p className="mt-1 text-xs text-muted">{example.summary}</p>
                  </div>
                </div>

                <div className="mt-3.5 flex flex-wrap gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent-text">
                    {result.serviceModel.model} (Rule{" "}
                    {result.serviceModel.matchedRuleId})
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-border bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-foreground">
                    {result.deploymentModel.model} (Rule{" "}
                    {result.deploymentModel.matchedRuleId})
                  </span>
                  {conflictCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-warning/40 bg-warning-soft px-2 py-1 text-[11px] font-medium text-warning">
                      <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                      {conflictCount} precedence note
                      {conflictCount > 1 ? "s" : ""}
                    </span>
                  )}
                </div>

                <dl className="mt-3.5 grid grid-cols-2 gap-2 rounded-lg border border-border bg-surface-subtle p-3 text-[11px] text-muted">
                  <div>
                    <dt className="font-medium text-foreground">Approach</dt>
                    <dd className="font-mono">
                      {example.input.applicationApproach}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-foreground">OS Control</dt>
                    <dd>{example.input.requiresOsControl ? "Yes" : "No"}</dd>
                  </div>
                  <div>
                    <dt className="font-medium text-foreground">On Campus</dt>
                    <dd>{example.input.mustStayOnCampus ? "Yes" : "No"}</dd>
                  </div>
                  <div>
                    <dt className="font-medium text-foreground">
                      Public / Shared
                    </dt>
                    <dd>
                      {example.input.usesPublicCloudResources ? "Public" : "Local"}{" "}
                      · {example.input.sharedByCommonOrgGroup ? "Shared" : "Solo"}
                    </dd>
                  </div>
                </dl>

                <p className="mt-3 text-xs leading-relaxed text-muted">
                  {result.serviceModel.explanation}
                </p>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
