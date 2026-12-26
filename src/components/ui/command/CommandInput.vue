<script setup lang="ts">
import type { PrimitiveProps } from "reka-ui";
import type { ClassValue } from "clsx";
import { ListboxFilter, useForwardProps } from "reka-ui";
import { Search } from "lucide-vue-next";
import { cn } from "@/lib/utils";
import { reactiveOmit } from "@vueuse/core";
import { useTemplateRef } from "vue";
import { useI18n } from "vue-i18n";
import InputGroup from "@/components/ui/input-group/InputGroup.vue";
import InputGroupButton from "@/components/ui/input-group/InputGroupButton.vue";

import { useCommand } from ".";

defineOptions({
  inheritAttrs: false,
});

const props = withDefaults(
  defineProps<{
    modelValue?: string | undefined;
    autoFocus?: boolean;
    disabled?: boolean;
    asChild?: boolean;
    as?: PrimitiveProps["as"] | undefined;
    class?: ClassValue | undefined;
  }>(),
  {
    modelValue: undefined,
    as: undefined,
    class: undefined,
  }
);

const delegatedProps: Record<string, unknown> = reactiveOmit(props, "class");

const forwardedProps = useForwardProps(delegatedProps);

const { filterState } = useCommand();
const { t } = useI18n();
const label = useTemplateRef<HTMLLabelElement>("label");

function clearSearch() {
  filterState.search = "";
  label.value?.control?.focus();
}
</script>

<template>
  <InputGroup class="flex-1 pr-1 has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-muted-foreground">
    <label ref="label" class="flex h-full min-w-0 flex-1 cursor-text items-center gap-2 pl-2">
      <Search class="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      <ListboxFilter
        v-bind="{ ...forwardedProps, ...$attrs }"
        v-model="filterState.search"
        data-slot="command-input"
        auto-focus
        :class="
          cn(
            'placeholder:text-muted-foreground h-8 min-w-0 flex-1 bg-transparent text-sm outline-hidden disabled:cursor-not-allowed disabled:opacity-50',
            props.class
          )
        "
      />
    </label>
    <InputGroupButton
      v-if="filterState.search && !disabled"
      size="sm"
      class="focus-visible:ring-muted-foreground"
      @keydown.enter.stop
      @keydown.space.stop
      @click="clearSearch"
    >
      {{ t("common.actions.clear") }}
    </InputGroupButton>
  </InputGroup>
</template>
