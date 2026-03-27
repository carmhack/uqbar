<script setup lang="ts">
import { RouterView } from 'vue-router'
</script>

<template>
  <div class="app-bg" aria-hidden="true" />
  <div class="app-content">
    <RouterView v-slot="{ Component }">
      <Transition name="fade" mode="out-in">
        <component :is="Component" />
      </Transition>
    </RouterView>
  </div>
</template>

<style scoped>
.app-content {
  position: relative;
  z-index: 1;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
}
</style>
