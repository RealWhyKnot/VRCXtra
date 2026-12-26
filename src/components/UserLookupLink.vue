<script setup lang="ts">
import { computed } from "vue";
import { lookupUser } from "../coordinators/user-coordinator";
import { userLookupLabel } from "../shared/utils/user-lookup";
import { logFailure } from "../stores/log-failure";

const props = defineProps<{ userId?: string | null | undefined; displayName?: string | null | undefined }>();
const label = computed(() => userLookupLabel(props.userId, props.displayName));

function openProfile() {
  void lookupUser({ userId: props.userId ?? undefined, displayName: props.displayName ?? undefined }).catch(logFailure("Failed to look up user:"));
}
</script>

<template>
  <button v-if="label" type="button" class="x-text-link" :title="label" aria-haspopup="dialog" @click.stop="openProfile">
    {{ label }}
  </button>
  <span v-else-if="displayName" class="min-w-0 truncate">{{ displayName }}</span>
</template>
