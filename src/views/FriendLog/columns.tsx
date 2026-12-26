import Button from "../../components/ui/button/Button.vue";
import Tooltip from "../../components/ui/tooltip/Tooltip.vue";
import TooltipContent from "../../components/ui/tooltip/TooltipContent.vue";
import TooltipTrigger from "../../components/ui/tooltip/TooltipTrigger.vue";
import { ArrowRight, ArrowUpDown, Trash2, X } from "lucide-vue-next";
import { storeToRefs } from "pinia";

import { formatDateFilter } from "../../coordinators/date-coordinator";
import { i18n } from "../../plugins/i18n";
import type { FriendLogHistoryRow } from "../../stores/friend-types";
import { useUiStore } from "../../stores/ui";
import { showUserDialog } from "../../coordinators/user-coordinator";
import type { VrcxColumn } from "../FriendList/vrcx-column";

const { t } = i18n.global;

function firstTruthy(...values: (string | null | undefined)[]): string {
  return values.find((value) => value) ?? "";
}

type FriendLogColumnsOptions = {
  onDelete: (row: FriendLogHistoryRow) => void;
  onDeletePrompt: (row: FriendLogHistoryRow) => void;
};

export const createColumns = ({ onDelete, onDeletePrompt }: FriendLogColumnsOptions): VrcxColumn<FriendLogHistoryRow>[] => {
  const { shiftHeld } = storeToRefs(useUiStore());

  return [
    {
      accessorKey: "created_at",
      size: 112,
      meta: { label: () => t("table.friendLog.date") },
      header: ({ column }) => (
        <Button variant="ghost" size="sm" class="px-0!" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          {t("table.friendLog.date")}
          <ArrowUpDown class="ml-1 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const shortText = formatDateFilter(row.original.created_at, "short");
        const longText = formatDateFilter(row.original.created_at, "long");

        return (
          <Tooltip>
            <TooltipTrigger asChild>
              <span class="tabular-nums text-muted-foreground">{shortText}</span>
            </TooltipTrigger>
            <TooltipContent side="right">
              <span>{longText}</span>
            </TooltipContent>
          </Tooltip>
        );
      },
    },
    {
      accessorKey: "type",
      size: 136,
      header: () => t("table.friendLog.type"),
      meta: { label: () => t("table.friendLog.type") },
      cell: ({ row }) => {
        const label = t(`view.friend_log.filters.${row.original.type ?? ""}`);
        return (
          <span class="text-muted-foreground" title={label}>
            {label}
          </span>
        );
      },
    },
    {
      accessorKey: "displayName",
      size: 184,
      minSize: 80,
      header: () => t("table.friendLog.user"),
      meta: {
        stretch: true,
        label: () => t("table.friendLog.user"),
      },
      cell: ({ row }) => {
        const original = row.original;
        const displayName = firstTruthy(original.displayName, original.userId);
        return (
          <span class="block w-full whitespace-normal wrap-break-word">
            {original.type === "DisplayName" ? (
              <span class="mr-1">
                {original.previousDisplayName}
                <ArrowRight class="mx-1 inline h-3 w-3" />
              </span>
            ) : null}
            {original.userId ? (
              <button type="button" class="x-text-link mr-2" title={displayName} onClick={() => showUserDialog(original.userId)}>
                {displayName}
              </button>
            ) : (
              displayName
            )}
            {original.type === "TrustLevel" ? (
              <span class="text-muted-foreground">
                ({original.previousTrustLevel}
                <ArrowRight class="mx-1 inline h-3 w-3" />
                {original.trustLevel})
              </span>
            ) : null}
          </span>
        );
      },
    },
    {
      id: "action",
      meta: {
        class: "text-right",
        label: () => t("table.friendLog.action"),
      },
      size: 72,
      maxSize: 72,
      header: () => t("table.friendLog.action"),
      enableSorting: false,
      cell: ({ row }) => {
        const original = row.original;
        return (
          <div class="flex justify-end">
            <button
              type="button"
              class="inline-flex size-6 items-center justify-center rounded-sm text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-foreground cursor-pointer"
              aria-label={t("common.actions.delete")}
              title={t("common.actions.delete")}
              onClick={() => (shiftHeld.value ? onDelete(original) : onDeletePrompt(original))}
            >
              {shiftHeld.value ? <X class="h-4 w-4 text-red-600" /> : <Trash2 class="h-4 w-4" />}
            </button>
          </div>
        );
      },
    },
  ];
};
