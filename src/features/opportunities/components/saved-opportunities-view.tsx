"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Bookmark, Trash2 } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select } from "@/components/ui/input";
import {
  SAVED_APPLICATION_STATUSES,
  SAVED_STATUS_LABELS,
} from "@/features/opportunities/schemas";
import type { AppErrorResponse } from "@/lib/errors/app-error";
import type { SavedApplicationStatus, SavedOpportunityItem } from "@/types/domain";

export function SavedOpportunitiesView({
  initialItems,
}: {
  initialItems: SavedOpportunityItem[];
}) {
  const router = useRouter();
  const [items, setItems] = React.useState(initialItems);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  async function handleStatusChange(
    item: SavedOpportunityItem,
    nextStatus: SavedApplicationStatus
  ) {
    setBusyId(item.opportunityId);
    setErrorMsg(null);
    try {
      const response = await fetch(`/api/opportunities/${item.opportunityId}/save`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicationStatus: nextStatus,
          notes: item.notes,
        }),
      });
      if (!response.ok) {
        const err = (await response.json()) as AppErrorResponse;
        setErrorMsg(err.error?.message ?? "Could not update status.");
        return;
      }
      setItems((prev) =>
        prev.map((row) =>
          row.opportunityId === item.opportunityId
            ? { ...row, applicationStatus: nextStatus }
            : row
        )
      );
      router.refresh();
    } catch {
      setErrorMsg("Network error while updating saved status.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(opportunityId: string) {
    setBusyId(opportunityId);
    setErrorMsg(null);
    try {
      const response = await fetch(`/api/opportunities/${opportunityId}/save`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const err = (await response.json()) as AppErrorResponse;
        setErrorMsg(err.error?.message ?? "Could not remove saved item.");
        return;
      }
      setItems((prev) => prev.filter((row) => row.opportunityId !== opportunityId));
      router.refresh();
    } catch {
      setErrorMsg("Network error while removing saved item.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-[28px] font-bold text-brand-900 sm:text-[32px]">
            Saved Opportunities
          </h1>
          <p className="text-[15px] text-text-muted">
            Track opportunities you saved and review eligibility details with your guardian.
          </p>
        </div>
        <Link
          href="/opportunities"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-control bg-brand-900 px-4 text-[14px] font-semibold text-white hover:bg-brand-700"
        >
          <Bookmark className="h-4 w-4" aria-hidden="true" />
          Browse Opportunities
        </Link>
      </div>

      {errorMsg ? <Alert tone="danger">{errorMsg}</Alert> : null}

      {items.length === 0 ? (
        <Card className="space-y-3 py-10 text-center">
          <CardTitle>No saved opportunities yet</CardTitle>
          <CardDescription>
            Save verified programmes from the Opportunities directory to keep track of them
            here.
          </CardDescription>
          <div className="pt-2">
            <Link
              href="/opportunities"
              className="inline-flex min-h-[44px] items-center rounded-control bg-brand-900 px-5 text-[14px] font-semibold text-white hover:bg-brand-700"
            >
              Explore Opportunities
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => (
            <Card key={item.id} className="space-y-4">
              <CardHeader className="mb-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone="brand">
                    {SAVED_STATUS_LABELS[item.applicationStatus]}
                  </Badge>
                  {item.opportunity.effectiveExpired ? (
                    <Badge tone="danger">Expired</Badge>
                  ) : null}
                  {item.opportunity.isSampleDemo ? (
                    <Badge tone="warning">Sample / Demo</Badge>
                  ) : null}
                </div>
                <CardTitle className="pt-2">{item.opportunity.title}</CardTitle>
                <CardDescription>{item.opportunity.organizerName}</CardDescription>
              </CardHeader>

              <div className="space-y-1.5">
                <label
                  htmlFor={`status-${item.opportunityId}`}
                  className="block text-[13px] font-semibold text-text"
                >
                  Application status
                </label>
                <Select
                  id={`status-${item.opportunityId}`}
                  value={item.applicationStatus}
                  disabled={busyId === item.opportunityId}
                  onChange={(e) =>
                    handleStatusChange(item, e.target.value as SavedApplicationStatus)
                  }
                >
                  {SAVED_APPLICATION_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {SAVED_STATUS_LABELS[st]}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                <Link
                  href={`/opportunities/${item.opportunityId}`}
                  className="inline-flex min-h-[44px] items-center gap-1.5 text-[14px] font-semibold text-brand-700 hover:underline"
                >
                  <span>Open details</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Button
                  variant="ghost"
                  isLoading={busyId === item.opportunityId}
                  onClick={() => handleRemove(item.opportunityId)}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Remove
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
