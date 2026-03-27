<script setup lang="ts">
import type { Book } from '@/types/book'
import { GENRE_LABELS } from '@/utils/labels'

interface Props {
  book: Book
  showYear?: boolean
  removable?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  showYear: true,
  removable: false,
})

const emit = defineEmits<{
  remove: [id: string]
}>()
</script>

<template>
  <div class="book-list-item glass">
    <div class="book-item-main">
      <span class="book-item-title">{{ book.title }}</span>
      <span class="book-item-author">
        {{ book.author }}<template v-if="showYear"> · {{ book.year }}</template>
      </span>
    </div>
    <div class="book-item-tags">
      <span
        v-for="g in book.genres.slice(0, 2)"
        :key="g"
        class="chip genre-chip"
      >{{ GENRE_LABELS[g] ?? g.replace(/_/g, ' ') }}</span>
    </div>
    <button
      v-if="removable"
      class="book-item-remove"
      aria-label="Rimuovi"
      @click.stop="emit('remove', book.id)"
    >✕</button>
  </div>
</template>

<style scoped>
.book-list-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-radius: var(--radius-md);
  transition: transform var(--transition-bounce), background var(--transition-fast);
}
.book-list-item:hover {
  transform: translateX(4px);
  background: var(--bg-surface-hover);
}

.book-item-main {
  display: flex;
  flex-direction: column;
  gap: 3px;
  flex: 1;
  min-width: 0;
}
.book-item-title {
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.book-item-author {
  font-size: 0.78rem;
  color: var(--text-muted);
}

.book-item-tags {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}
.book-item-remove {
  flex-shrink: 0;
  background: none;
  border: none;
  color: var(--text-faint);
  font-size: 0.78rem;
  cursor: pointer;
  padding: 4px 6px;
  border-radius: var(--radius-sm);
  transition: color var(--transition-fast);
  margin-left: 4px;
}
.book-item-remove:hover {
  color: rgba(220, 100, 100, 0.9);
}

.genre-chip {
  display: inline-flex;
  align-items: center;
  padding: 4px 12px;
  border-radius: var(--radius-full);
  background: var(--accent-glow);
  border: 1px solid rgba(200, 169, 110, 0.25);
  color: var(--accent);
  font-size: 0.75rem;
  letter-spacing: 0.02em;
}
</style>
