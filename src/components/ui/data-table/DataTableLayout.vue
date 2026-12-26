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
            <ContextMenuContent v-if="showHeaderContextMenu" class="w-48">
              <ContextMenuCheckboxItem
                v-for="col in toggleableColumns"
                :key="col.id"
                :model-value="col.getIsVisible()"
                @select.prevent
                @update:model-value="col.toggleVisibility(!!$event)"
              >
                {{ resolveHeaderLabel(col) }}
              </ContextMenuCheckboxItem>
              <template v-if="tcColumnOrderLocked != null">
                <ContextMenuSeparator v-if="toggleableColumns.length" />
                <ContextMenuCheckboxItem :model-value="tcColumnOrderLocked" @select.prevent @update:model-value="setColumnOrderLocked">
                  {{ t("table.header_menu.lock_column_order") }}
                </ContextMenuCheckboxItem>
              </template>
              <template v-if="tcResetAll">
                <ContextMenuSeparator v-if="toggleableColumns.length || tcColumnOrderLocked != null" />
                <ContextMenuItem inset @select="tcResetAll">
                  {{ t("table.header_menu.reset_all") }}
                </ContextMenuItem>
              </template>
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
      <div v-if="pageSizes.length" class="dt-pagination-sizes inline-flex items-center gap-2">
        <span class="hidden text-[13px] text-muted-foreground @min-[42rem]/pager:inline">{{ t("table.pagination.rows_per_page") }}</span>
        <Select v-model="pageSizeValue">
          <SelectTrigger size="sm" :aria-label="t('table.pagination.rows_per_page')">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="size in pageSizes" :key="size" :value="String(size)">{{ size }}</SelectItem>
          </SelectContent>
        </Select>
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
          <PaginationFirst size="icon-sm" class="hidden @min-[18rem]/pager:inline-flex @min-[28rem]/pager:hidden" :aria-label="t('table.pagination.first')">
            <ChevronsLeft />
          </PaginationFirst>
          <PaginationPrevious size="sm" class="@max-[48rem]/pager:size-8 @max-[48rem]/pager:[&>span]:hidden" :aria-label="t('table.pagination.previous')" />
          <span class="px-2 whitespace-nowrap @min-[28rem]/pager:hidden">{{ currentPage }} / {{ pageCount }}</span>
          <template v-for="(item, index) in items" :key="item.type === 'page' ? `page-${item.value}` : `ellipsis-${index}`">
            <PaginationItem
              v-if="item.type === 'page'"
              size="icon-sm"
              class="hidden w-auto min-w-8 px-1 @min-[28rem]/pager:inline-flex"
              :value="item.value"
              :is-active="item.value === currentPage"
            >
              {{ item.value }}
            </PaginationItem>
            <PaginationEllipsis v-else class="hidden size-8 @min-[28rem]/pager:flex" />
          </template>
          <PaginationNext size="sm" class="@max-[48rem]/pager:size-8 @max-[48rem]/pager:[&>span]:hidden" :aria-label="t('table.pagination.next')" />
          <PaginationLast size="icon-sm" class="hidden @min-[18rem]/pager:inline-flex @min-[28rem]/pager:hidden" :aria-label="t('table.pagination.last')">
            <ChevronsRight />
          </PaginationLast>
        </PaginationContent>
      </Pagination>
    </div>
  </div>
</template>

<script setup lang="ts" generic="TData extends RowData">
import { ChevronsLeft, ChevronsRight } from "lucide-vue-next";
import { computed, nextTick, ref, watch, type CSSProperties } from "vue";
import { DragDropProvider, type DragEndEvent } from "@dnd-kit/vue";
import { FlexRender, type RowData, type SortingState } from "@tanstack/vue-table";
import Spinner from "@/components/ui/spinner/Spinner.vue";
import { isSortable } from "@dnd-kit/vue/sortable";
import { useAppearanceSettingsStore } from "@/stores/settings/appearance";
import { useI18n } from "vue-i18n";
import type { useVrcxVueTable } from "@/lib/table/use-vrcx-vue-table";

import ContextMenu from "../context-menu/ContextMenu.vue";
import ContextMenuCheckboxItem from "../context-menu/ContextMenuCheckboxItem.vue";
import ContextMenuContent from "../context-menu/ContextMenuContent.vue";
import ContextMenuItem from "../context-menu/ContextMenuItem.vue";
import ContextMenuSeparator from "../context-menu/ContextMenuSeparator.vue";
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
import { asRecord, getColStyle, getToggleableColumns, isReorderable, isSpacer, resolveHeaderLabel } from "./data-table-helpers.ts";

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
    rowClass: null,
    enableColumnReorder: true,
    enableColumnVisibility: true,
    autoHeight: false,
  }
);

const { t } = useI18n();
const tableScrollRef = ref<HTMLElement | null>(null);

const tableMeta = computed(() => props.table.options.meta);

const tcResetAll = computed(() => tableMeta.value?.resetAll ?? null);
const tcColumnOrderLocked = computed(() => tableMeta.value?.columnOrderLocked?.value ?? null);

const setColumnOrderLocked = (isLocked: boolean) => {
  const columnOrderLocked = tableMeta.value?.columnOrderLocked;
  if (columnOrderLocked) columnOrderLocked.value = isLocked;
};

const showHeaderContextMenu = computed(() => props.enableColumnVisibility || tcResetAll.value !== null || tcColumnOrderLocked.value != null);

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

const toggleableColumns = computed(() => (props.enableColumnVisibility ? getToggleableColumns(props.table.getAllLeafColumns()) : []));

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
  if (!activate) return { class: common };
  return {
    class: [...common, "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"],
    tabindex: 0,
    onClick: () => activate(row),
    onKeydown(event: KeyboardEvent) {
      if (event.target !== event.currentTarget || event.isComposing || event.repeat || event.defaultPrevented) return;
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      activate(row);
    },
  };
}
</script>
