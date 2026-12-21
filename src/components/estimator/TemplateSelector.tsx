"use client";

import {
  Building2,
  GraduationCap,
  ShoppingCart,
  SlidersHorizontal,
  UtensilsCrossed,
} from "lucide-react";
import type { WorkloadTemplate, WorkloadTemplateId } from "@/types/workload";

const TEMPLATE_ICONS: Record<
  WorkloadTemplateId,
  React.ComponentType<{ className?: string }>
> = {
  "college-erp": Building2,
  "food-delivery": UtensilsCrossed,
  ecommerce: ShoppingCart,
  "student-portal": GraduationCap,
  custom: SlidersHorizontal,
};

interface TemplateSelectorProps {
  templates: readonly WorkloadTemplate[];
  selectedId: WorkloadTemplateId;
  onSelect: (templateId: WorkloadTemplateId) => void;
}

/**
 * Lets users pick one of the 5 predefined workload templates.
 * Selecting a template immediately fills illustrative sample values and its
 * 24-hour traffic curve.
 */
export function TemplateSelector({
  templates,
  selectedId,
  onSelect,
}: TemplateSelectorProps) {
  return (
    <fieldset className="rounded-xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <legend className="text-sm font-semibold text-foreground">
          1. Choose a Workload Template
        </legend>
        <span className="rounded-full border border-warning/35 bg-warning-soft px-2.5 py-0.5 text-[11px] font-medium text-warning">
          Illustrative sample values
        </span>
      </div>
      <p className="mt-1 text-xs text-muted">
        Start with a realistic preset and edit any number below. Sample presets
        are for demonstration only — official pricing comes from the ABES rate
        card.
      </p>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {templates.map((template) => {
          const Icon = TEMPLATE_ICONS[template.id];
          const isSelected = template.id === selectedId;

          return (
            <button
              key={template.id}
              type="button"
              onClick={() => onSelect(template.id)}
              aria-pressed={isSelected}
              className={`group flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                isSelected
                  ? "border-accent bg-accent-soft/70"
                  : "border-border bg-surface hover:border-border-strong hover:bg-surface-subtle/70"
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                    isSelected
                      ? "bg-accent text-white"
                      : "bg-surface-subtle text-muted group-hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                    isSelected
                      ? "bg-accent/15 text-accent-text"
                      : "bg-surface-subtle text-muted"
                  }`}
                >
                  {template.shortTag}
                </span>
              </div>

              <span className="mt-3 text-sm font-semibold text-foreground">
                {template.name}
              </span>
              <span className="mt-1 text-[11px] leading-snug text-muted">
                {template.description}
              </span>
              <span className="mt-2.5 font-mono text-[10px] text-accent-text">
                {template.highlights}
              </span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
