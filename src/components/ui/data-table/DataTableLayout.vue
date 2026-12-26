<template>
  <div :class="['flex flex-col min-w-0 data-table', autoHeight && 'flex-1 min-h-0 overflow-hidden']">
    <div v-if="$slots['toolbar']" class="@container/toolbar mb-2 min-w-0">
      <slot name="toolbar"></slot>
    </div>

    <DataTableEmpty v-if="retry" :retry="retry" :loading="loading" />
    <div v-else :class="['rounded-md', autoHeight && 'flex-1 min-h-0 flex flex-col overflow-hidden']">
      <div
        ref="tableScrollRef"
        :class="['relative max-w-full scroll-pt-10 overflow-auto overscroll-contain', autoHeight && 'flex-1 min-h-0']"
        :style="tableStyle"
      >
        <Table :class="tableClassValue" :style="tableElementStyle">
          <colgroup>
            <col v-for="col in table.getVisibleLeafColumns()" :key="col.id" :style="getColStyle(col)" />
          </colgroup>
          <ContextMenu>
            <ContextMenuTrigger as-child :disabled="!showHeaderContextMenu">
              <TableHeader>
                <TableRow v-for="headerGroup in table.getHeaderGroups()" :key="headerGroup.id">
                  <template v-if="effectiveColumnReorder">
                    <DragDropProvider :key="dndContextKey" @drag-end="onHeaderDragEnd">
                      <template v-for="header in headerGroup.headers" :key="header.id">
                        <SortableTableHead
                          v-if="reorderableIndexes.has(header.column.id)"
                          :header="header"
                          :index="reorderableIndexes.get(header.column.id) ?? 0"
                          :header-class="getHeaderClass(header)"
                          :pinned-style="getPinnedStyle(header.column)"
                        />
                        <TableHead v-else :class="getHeaderClass(header)" :style="getPinnedStyle(header.column)">
                          <template v-if="!header.isPlaceholder">
                            <FlexRender :render="header.column.columnDef.header" :props="header.getContext()" />
                            <div
                              v-if="header.column.getCanResize?.()"
                              class="absolute right-0 top-0 h-full w-2 cursor-col-resize touch-none select-none opacity-0 transition-opacity group-hover:opacity-100"
                              @mousedown.stop="header.getResizeHandler?.()($event)"
                              @touchstart.stop="header.getResizeHandler?.()($event)"
                            >
                              <div class="absolute right-0 top-0 h-full w-px bg-border dark:bg-border dark:brightness-[2]" />
                            </div>
                          </template>
                        </TableHead>
                      </template>
                    </DragDropProvider>
                  </template>
                  <template v-else>
                    <TableHead v-for="header in headerGroup.headers" :key="header.id" :class="getHeaderClass(header)" :style="getPinnedStyle(header.column)">
                      <template v-if="!header.isPlaceholder">
                        <FlexRender :render="header.column.columnDef.header" :props="header.getContext()" />
                        <div
                          v-if="header.column.getCanResize?.()"
                          class="absolute right-0 top-0 h-full w-2 cursor-col-resize touch-none select-none opacity-0 transition-opacity group-hover:opacity-100"
                          @mousedown.stop="header.getResizeHandler?.()($event)"
                          @touchstart.stop="header.getResizeHandler?.()($event)"
                        >
                          <div class="absolute right-0 top-0 h-full w-px bg-border dark:bg-border dark:brightness-[2]" />
                        </div>
                      </template>
                    </TableHead>
                  </template>
                </TableRow>
              </TableHeader>
            </ContextMenuTrigger>
            <ContextMenuContent v-if="showHeaderContextMenu" class="w-56">
              <DataTableColumnOptions context :columns="toggleableColumns" :locked="tcColumnOrderLocked" :reset="tcResetAll" @lock="setColumnOrderLocked" />
            </ContextMenuContent>
          </ContextMenu>
          <TableBody>
            <template v-if="table.getRowModel().rows?.length">
              <template v-for="row in table.getRowModel().rows" :key="row.id">
                <ContextMenu v-if="$slots['row-context-menu']">
                  <ContextMenuTrigger as-child>
                    <TableRow v-bind="rowAttributes(row)">
                      <TableCell v-for="cell in row.getVisibleCells()" :key="cell.id" :class="getCellClass(cell)" :style="getPinnedStyle(cell.column)">
                        <FlexRender :render="cell.column.columnDef.cell" :props="cell.getContext()" />
                      </TableCell>
                    </TableRow>
                  </ContextMenuTrigger>
                  <slot name="row-context-menu" :row="row" />
                </ContextMenu>
                <TableRow v-else v-bind="rowAttributes(row)">
                  <TableCell v-for="cell in row.getVisibleCells()" :key="cell.id" :class="getCellClass(cell)" :style="getPinnedStyle(cell.column)">
                    <FlexRender :render="cell.column.columnDef.cell" :props="cell.getContext()" />
                  </TableCell>
                </TableRow>
                <TableRow v-if="row.getIsExpanded() && (expandedRenderer || $slots['expanded'])">
                  <TableCell :colspan="row.getVisibleCells().length">
                    <template v-if="$slots['expanded']">
                      <slot name="expanded" :row="row"></slot>
                    </template>
                    <template v-else>
                      <FlexRender :render="expandedRenderer" :props="{ row }" />
                    </template>
                  </TableCell>
                </TableRow>
              </template>
            </template>
          </TableBody>
        </Table>
        <div v-if="!table.getRowModel().rows.length" class="sticky left-0 w-full min-w-0 py-2 text-center">
          <slot name="empty">
            <DataTableEmpty v-if="!loading" :type="emptyType" />
          </slot>
        </div>
        <div v-if="loading" class="absolute inset-0 z-20 flex items-center justify-center bg-background/60">
          <Spinner class="text-2xl" />
        </div>
      </div>
    </div>

    <div
      v-if="!retry && showPagination && totalItems > 0"
      class="dt-pagination @container/pager mt-2 flex w-full flex-wrap items-center justify-between gap-2 tabular-nums"
    >
      <div v-if="pageSizes.length || toggleableColumns.length" class="dt-pagination-sizes inline-flex items-center gap-2">
        <template v-if="pageSizes.length">
          <span class="hidden text-[13px] text-muted-foreground @min-[47rem]/pager:inline">{{ t("table.pagination.rows_per_page") }}</span>
          <Select v-model="pageSizeValue">
            <SelectTrigger size="sm" :aria-label="t('table.pagination.rows_per_page')">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem v-for="size in pageSizes" :key="size" :value="String(size)">{{ size }}</SelectItem>
            </SelectContent>
          </Select>
        </template>
        <DropdownMenu v-if="toggleableColumns.length">
          <DropdownMenuTrigger as-child>
            <Button variant="outline" size="sm" class="@max-[36rem]/pager:size-8 @max-[36rem]/pager:p-0" :aria-label="columnsLabel" :title="columnsLabel">
              <Columns3 aria-hidden="true" />
              <span class="hidden @min-[36rem]/pager:inline">{{ columnsLabel }}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent class="w-56" side="top" align="start">
            <DropdownMenuLabel>{{ columnsLabel }}</DropdownMenuLabel>
            <DataTableColumnOptions :columns="toggleableColumns" :locked="tcColumnOrderLocked" :reset="tcResetAll" @lock="setColumnOrderLocked" />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <Pagination
        v-if="totalItems > pageSizeProxy"
        v-slot="{ pageCount }"
        v-model:page="currentPage"
        :total="totalItems"
        :items-per-page="pageSizeProxy"
        :sibling-count="1"
        show-edges
        :class="{ 'mx-auto': !pageSizes.length }"
      >
        <PaginationContent v-slot="{ items }">
          <PaginationFirst size="icon-sm" class="hidden @min-[20rem]/pager:inline-flex @min-[30rem]/pager:hidden" :aria-label="t('table.pagination.first')">
            <ChevronsLeft />
          </PaginationFirst>
          <PaginationPrevious size="sm" class="@max-[48rem]/pager:size-8 @max-[48rem]/pager:[&>span]:hidden" :aria-label="t('table.pagination.previous')" />
          <span class="px-2 whitespace-nowrap @min-[30rem]/pager:hidden">{{ currentPage }} / {{ pageCount }}</span>
          <template v-for="(item, index) in items" :key="item.type === 'page' ? `page-${item.value}` : `ellipsis-${index}`">
            <PaginationItem
              v-if="item.type === 'page'"
              size="icon-sm"
              class="hidden w-auto min-w-8 px-1 @min-[30rem]/pager:inline-flex"
              :value="item.value"
              :is-active="item.value === currentPage"
            >
              {{ item.value }}
            </PaginationItem>
            <PaginationEllipsis v-else class="hidden size-8 @min-[30rem]/pager:flex" />
          </template>
          <PaginationNext size="sm" class="@max-[48rem]/pager:size-8 @max-[48rem]/pager:[&>span]:hidden" :aria-label="t('table.pagination.next')" />
          <PaginationLast size="icon-sm" class="hidden @min-[20rem]/pager:inline-flex @min-[30rem]/pager:hidden" :aria-label="t('table.pagination.last')">
            <ChevronsRight />
          </PaginationLast>
        </PaginationContent>
      </Pagination>
    </div>
  </div>
</template>

<script setup lang="ts" generic="TData extends RowData">
import { ChevronsLeft, ChevronsRight, Columns3 } from "lucide-vue-next";
import { computed, nextTick, ref, watch, type CSSProperties } from "vue";
import { DragDropProvider, type DragEndEvent } from "@dnd-kit/vue";
import { FlexRender, type RowData, type SortingState } from "@tanstack/vue-table";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import { isSortable } from "@dnd-kit/vue/sortable";
import { useAppearanceSettingsStore } from "@/stores/settings/appearance";
import { useI18n } from "vue-i18n";
import type { useVrcxVueTable } from "@/lib/table/use-vrcx-vue-table";

import ContextMenu from "../context-menu/ContextMenu.vue";
import Button from "../button/Button.vue";
import DropdownMenu from "../dropdown-menu/DropdownMenu.vue";
import DropdownMenuTrigger from "../dropdown-menu/DropdownMenuTrigger.vue";
import DropdownMenuContent from "../dropdown-menu/DropdownMenuContent.vue";
import DropdownMenuLabel from "../dropdown-menu/DropdownMenuLabel.vue";
import DataTableColumnOptions from "./DataTableColumnOptions.vue";
import ContextMenuContent from "../context-menu/ContextMenuContent.vue";
import ContextMenuTrigger from "../context-menu/ContextMenuTrigger.vue";
import Pagination from "../pagination/Pagination.vue";
import PaginationContent from "../pagination/PaginationContent.vue";
import PaginationEllipsis from "../pagination/PaginationEllipsis.vue";
import PaginationFirst from "../pagination/PaginationFirst.vue";
import PaginationLast from "../pagination/PaginationLast.vue";
import PaginationItem from "../pagination/PaginationItem.vue";
import PaginationNext from "../pagination/PaginationNext.vue";
import PaginationPrevious from "../pagination/PaginationPrevious.vue";
import Table from "../table/Table.vue";
import TableBody from "../table/TableBody.vue";
import TableCell from "../table/TableCell.vue";
import TableHead from "../table/TableHead.vue";
import TableHeader from "../table/TableHeader.vue";
import TableRow from "../table/TableRow.vue";
import Select from "../select/Select.vue";
import SelectContent from "../select/SelectContent.vue";
import SelectItem from "../select/SelectItem.vue";
import SelectTrigger from "../select/SelectTrigger.vue";
import SelectValue from "../select/SelectValue.vue";
import { asRecord, getColStyle, getToggleableColumns, isReorderable, isSpacer } from "./data-table-helpers.ts";

import DataTableEmpty from "./DataTableEmpty.vue";
import SortableTableHead from "./SortableTableHead.vue";

const appearanceSettingsStore = useAppearanceSettingsStore();

type DataTable = ReturnType<typeof useVrcxVueTable<TData>>["table"];
type RowItem = ReturnType<DataTable["getRowModel"]>["rows"][number];
type CellItem = ReturnType<RowItem["getVisibleCells"]>[number];
type HeaderItem = ReturnType<DataTable["getHeaderGroups"]>[number]["headers"][number];
type ColumnItem = ReturnType<DataTable["getAllLeafColumns"]>[number];
type ClassInput = string | false | null | undefined;

const props = withDefaults(
  defineProps<{
    table: DataTable;
    tableClass?: string | string[] | null | undefined;
    tableStyle?: CSSProperties | null | undefined;
    loading?: boolean;
    filtered?: boolean;
    retry?: (() => void) | undefined;
    totalItems?: number;
    pageSizes?: number[];
    showPagination?: boolean;
    onPageSizeChange?: ((size: number) => void) | null | undefined;
    onPageChange?: ((page: number) => void) | null | undefined;
    onSortChange?: ((sorting: SortingState) => void) | null | undefined;
    onRowClick?: ((row: RowItem) => void) | null | undefined;
    rowDetailsLabel?: ((row: RowItem) => string | undefined) | undefined;
    rowClass?: ((row: RowItem) => string | null | undefined) | null | undefined;
    enableColumnReorder?: boolean;
    enableColumnVisibility?: boolean;
    autoHeight?: boolean;
  }>(),
  {
    retry: undefined,
    tableClass: null,
    tableStyle: null,
    loading: false,
    totalItems: 0,
    pageSizes: () => [],
    showPagination: true,
    onPageSizeChange: null,
    onPageChange: null,
    onSortChange: null,
    onRowClick: null,
    rowDetailsLabel: undefined,
    rowClass: null,
    enableColumnReorder: true,
    enableColumnVisibility: true,
    autoHeight: false,
  }
);

const { t } = useI18n();
const columnsLabel = computed(() => t("dashboard.widget.config.columns"));
const tableScrollRef = ref<HTMLElement | null>(null);

const tableMeta = computed(() => props.table.options.meta);

const tcResetAll = computed(() => tableMeta.value?.resetAll ?? null);
const tcColumnOrderLocked = computed(() => tableMeta.value?.columnOrderLocked?.value ?? null);

const setColumnOrderLocked = (isLocked: boolean) => {
  const columnOrderLocked = tableMeta.value?.columnOrderLocked;
  if (columnOrderLocked) columnOrderLocked.value = isLocked;
};

const toggleableColumns = computed(() => (props.enableColumnVisibility ? getToggleableColumns(props.table.getAllLeafColumns()) : []));
const showHeaderContextMenu = computed(() => toggleableColumns.value.length > 0 || tcResetAll.value !== null || tcColumnOrderLocked.value != null);

const effectiveColumnReorder = computed(() => props.enableColumnReorder && tcColumnOrderLocked.value !== true);

const dndContextKey = computed(() =>
  props.table
    .getVisibleLeafColumns()
    .map((c) => c.id)
    .join(",")
);

const emptyType = computed(() => (!props.filtered && props.table.getCoreRowModel().rows.length === 0 ? "nodata" : "nomatch"));

const expandedRenderer = computed(() => {
  for (const column of props.table.getAllColumns()) {
    const expandedRow = asRecord(column.columnDef.meta)["expandedRow"];
    if (expandedRow) {
      return expandedRow;
    }
  }
  return null;
});

const joinClasses = (...values: (ClassInput | ClassInput[])[]) =>
  values
    .flatMap((value) => (Array.isArray(value) ? value : [value]))
    .filter(Boolean)
    .join(" ");

const tableClassValue = computed(() => joinClasses("table-fixed w-full", props.tableClass));

const tableElementStyle = computed(() => {
  const size = props.table.getTotalSize();
  if (!Number.isFinite(size) || size <= 0) return undefined;
  return { minWidth: `${size}px` };
});

const isClassGetter = (value: unknown): value is (ctx: unknown) => ClassInput => typeof value === "function";

const resolveClassValue = (value: unknown, ctx: unknown): ClassInput => {
  if (isClassGetter(value)) {
    return value(ctx);
  }
  return typeof value === "string" ? value : undefined;
};

const getPinnedState = (col: ColumnItem) => {
  try {
    return col.getIsPinned();
  } catch {
    return false;
  }
};

const getPinnedStyle = (col: ColumnItem) => {
  const pinned = getPinnedState(col);
  if (!pinned) return null;

  if (pinned === "start") {
    const left = col.getStart("start");
    return { left: `${left}px` };
  }

  const right = col.getAfter("end");
  return { right: `${right}px` };
};

const reorderableIndexes = computed(() => {
  const indexes = new Map<string, number>();
  for (const column of props.table.getVisibleLeafColumns()) {
    if (isReorderable({ column }, getPinnedState)) indexes.set(column.id, indexes.size);
  }
  return indexes;
});

const onHeaderDragEnd = (event: DragEndEvent) => {
  if (event.canceled) return;
  const { source } = event.operation;
  if (!isSortable(source)) return;

  const { initialIndex, index } = source;
  if (initialIndex === index) return;

  const indexes = reorderableIndexes.value;
  const ordered = [...indexes.keys()];
  if (initialIndex < 0 || initialIndex >= ordered.length || index < 0 || index >= ordered.length) return;
  const [moved] = ordered.splice(initialIndex, 1);
  if (!moved) return;
  ordered.splice(index, 0, moved);

  const fullOrder = props.table.getAllLeafColumns().map(({ id }) => {
    const position = indexes.get(id);
    return position === undefined ? id : (ordered[position] ?? id);
  });
  props.table.setColumnOrder(fullOrder);
};

const getHeaderClass = (header: HeaderItem) => {
  const column = header.column;
  const columnDef = asRecord(column.columnDef);
  const meta = asRecord(column.columnDef.meta);
  const pinned = getPinnedState(column);
  return joinClasses(
    "sticky top-0 bg-muted text-muted-foreground group",
    pinned ? "z-30" : "z-20",
    isSpacer(column) && "p-0",
    resolveClassValue(meta["class"], header.getContext()),
    resolveClassValue(meta["headerClass"], header.getContext()),
    resolveClassValue(meta["thClass"], header.getContext()),
    resolveClassValue(columnDef["class"], header.getContext()),
    resolveClassValue(columnDef["headerClass"], header.getContext())
  );
};

const getCellClass = (cell: CellItem) => {
  const columnDef = asRecord(cell.column.columnDef);
  const meta = asRecord(cell.column.columnDef.meta);
  const pinned = getPinnedState(cell.column);
  return joinClasses(
    pinned && "sticky bg-background z-10",
    isSpacer(cell.column) && "p-0",
    resolveClassValue(meta["class"], cell.getContext()),
    resolveClassValue(meta["cellClass"], cell.getContext()),
    resolveClassValue(meta["tdClass"], cell.getContext()),
    resolveClassValue(columnDef["class"], cell.getContext()),
    resolveClassValue(columnDef["cellClass"], cell.getContext())
  );
};

const handlePageSizeChange = (size: number) => {
  props.onPageSizeChange?.(size);
  props.table.setPageSize(size);
};

const pageSizeProxy = computed(() => props.table.atoms.pagination.get().pageSize);

watch(
  [pageSizeProxy, () => props.pageSizes],
  ([current, sizes]) => {
    if (!sizes.length || sizes.includes(current)) {
      return;
    }
    const nearest = sizes.reduce((prev, s) => (Math.abs(s - current) < Math.abs(prev - current) ? s : prev));
    handlePageSizeChange(nearest);
  },
  { immediate: true }
);

const pageSizeValue = computed({
  get: () => String(pageSizeProxy.value),
  set: (value: string) => handlePageSizeChange(Number(value)),
});

const currentPage = computed({
  get: () => props.table.atoms.pagination.get().pageIndex + 1,
  set: (page: number) => {
    props.table.setPageIndex(page - 1);
    props.onPageChange?.(page);
  },
});

const sortBy = computed(() => props.table.atoms.sorting.get());

watch(sortBy, (newSorting) => {
  props.onSortChange?.(newSorting);
});

watch(
  () => props.table.getPageCount(),
  (pageCount) => {
    if (pageCount <= 0) return;
    const pageIndex = props.table.atoms.pagination.get().pageIndex;
    if (pageIndex >= pageCount) {
      props.table.setPageIndex(pageCount - 1);
    }
  }
);

watch([currentPage, pageSizeProxy], async () => {
  await nextTick();
  if (tableScrollRef.value) {
    tableScrollRef.value.scrollTop = 0;
  }
});

function rowAttributes(row: RowItem) {
  const activate = props.onRowClick;
  const common = ["group/row", appearanceSettingsStore.isDataTableStriped && "even:bg-muted/20", props.rowClass?.(row)];
  const label = props.rowDetailsLabel?.(row);
  if (!activate || (props.rowDetailsLabel && !label)) return { class: common };
  return {
    class: [
      ...common,
      "cursor-pointer hover:bg-accent focus-visible:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
    ],
    tabindex: 0,
    "aria-haspopup": label ? "dialog" : undefined,
    "aria-label": label ? `${t("common.actions.open")} ${label}` : undefined,
    onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.detail > 1) return;
      if (
        event.target instanceof Element &&
        event.target.closest('button,a,input,select,textarea,label,[contenteditable="true"],[role="button"],[role="checkbox"],[role="link"]')
      )
        return;
      const selection = window.getSelection();
      if (event.currentTarget instanceof Element && selection && !selection.isCollapsed && selection.containsNode(event.currentTarget, true)) return;
      activate(row);
    },
    onKeydown(event: KeyboardEvent) {
      if (event.target !== event.currentTarget || event.isComposing || event.repeat || event.defaultPrevented) return;
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      activate(row);
    },
  };
}
</script>
