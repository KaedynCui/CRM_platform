"use client";

import React from "react";
import { Check } from "lucide-react";
import { PIPELINE_STAGES, PipelineStage } from "@/lib/deal-detail-types";

interface StagePipelineProps {
  currentStage: string;
  onStageChange: (stage: PipelineStage) => void;
  disabled?: boolean;
}

export default function StagePipeline({
  currentStage,
  onStageChange,
  disabled = false,
}: StagePipelineProps) {
  const currentIndex = PIPELINE_STAGES.findIndex((s) => s.key === currentStage);

  return (
    <div className="w-full bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {PIPELINE_STAGES.map((stage, index) => {
            const isCompleted = index < currentIndex;
            const isCurrent = index === currentIndex;
            const isClickable = !disabled;

            return (
              <React.Fragment key={stage.key}>
                {/* Stage dot and label */}
                <button
                  onClick={() => isClickable && onStageChange(stage.key)}
                  disabled={disabled}
                  className={`
                    flex flex-col items-center gap-2 group transition-all
                    ${isClickable ? "cursor-pointer" : "cursor-default"}
                    ${disabled ? "opacity-60" : ""}
                  `}
                >
                  {/* Circle indicator */}
                  <div
                    className={`
                      relative flex items-center justify-center w-10 h-10 rounded-full border-2 transition-all
                      ${
                        isCompleted
                          ? "bg-emerald-500 border-emerald-500 text-white"
                          : isCurrent
                          ? "bg-blue-500 border-blue-500 text-white ring-4 ring-blue-100"
                          : "bg-white border-slate-300 text-slate-400 group-hover:border-slate-400"
                      }
                    `}
                  >
                    {isCompleted ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      <span className="text-sm font-semibold">{index + 1}</span>
                    )}
                  </div>

                  {/* Stage label */}
                  <span
                    className={`
                      text-xs font-medium transition-colors whitespace-nowrap
                      ${
                        isCurrent
                          ? "text-blue-600"
                          : isCompleted
                          ? "text-emerald-600"
                          : "text-slate-500 group-hover:text-slate-700"
                      }
                    `}
                  >
                    {stage.label}
                  </span>
                </button>

                {/* Connector line */}
                {index < PIPELINE_STAGES.length - 1 && (
                  <div className="flex-1 mx-2">
                    <div
                      className={`
                        h-0.5 w-full transition-colors
                        ${index < currentIndex ? "bg-emerald-500" : "bg-slate-200"}
                      `}
                    />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
}
