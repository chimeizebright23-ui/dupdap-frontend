"use client";

import { useEffect, useMemo, useState } from "react";

export type SettlementStatus =
  | "PENDING_APPROVAL"
  | "FAILED"
  | "COMPLETED"
  | "PROCESSING"
  | "CANCELLED"
  | string;

export interface Settlement {
  id: string;
  status: SettlementStatus;
  [key: string]: unknown;
}

export interface SettlementTabsProps {
  settlements: Settlement[];
  renderSettlement?: (settlement: Settlement) => React.ReactNode;
  onTabChange?: (tab: SettlementTabKey) => void;
}

export type SettlementTabKey = "needs_attention" | "all";

const NEEDS_ATTENTION_STATUSES: ReadonlySet<SettlementStatus> = new Set([
  "PENDING_APPROVAL",
  "FAILED",
]);

export function isNeedsAttention(status: SettlementStatus): boolean {
  return NEEDS_ATTENTION_STATUSES.has(status);
}

export default function SettlementTabs({
  settlements,
  renderSettlement,
  onTabChange,
}: SettlementTabsProps) {
  const needsAttention = useMemo(
    () => settlements.filter((s) => isNeedsAttention(s.status)),
    [settlements]
  );

  const [activeTab, setActiveTab] = useState<SettlementTabKey>("all");

  // Default to the "Needs attention" tab when urgent settlements exist.
  useEffect(() => {
    if (needsAttention.length > 0) {
      setActiveTab("needs_attention");
    }
  }, [needsAttention.length]);

  const handleTabChange = (tab: SettlementTabKey) => {
    setActiveTab(tab);
    onTabChange?.(tab);
  };

  const visibleSettlements =
    activeTab === "needs_attention" ? needsAttention : settlements;

  return (
    <div>
      <div role="tablist" aria-label="Settlement filters">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "needs_attention"}
          onClick={() => handleTabChange("needs_attention")}
        >
          Needs attention
          {needsAttention.length > 0 && (
            <span
              className="ml-2 inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-800"
              aria-label={`${needsAttention.length} settlements need attention`}
            >
              {needsAttention.length}
            </span>
          )}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "all"}
          onClick={() => handleTabChange("all")}
        >
          All
        </button>
      </div>

      <div role="tabpanel">
        {visibleSettlements.length === 0 ? (
          <p className="text-sm text-gray-500">
            {activeTab === "needs_attention"
              ? "No settlements need attention."
              : "No settlements found."}
          </p>
        ) : (
          <ul>
            {visibleSettlements.map((settlement) => (
              <li key={settlement.id}>
                {renderSettlement ? (
                  renderSettlement(settlement)
                ) : (
                  <span>{settlement.id}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
