<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAppStore } from '@/stores/app'

interface Props {
  /** 'app' mostra nav links + profile btn; 'profile' mostra back btn */
  variant?: 'app' | 'profile'
  backLabel?: string
  /** Destinazione back. '/app' viene risolto dinamicamente alla modalità corrente. */
  backTo?: string
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'app',
  backLabel: 'Indietro',
  backTo: '/app',
})

const router = useRouter()
const route  = useRoute()
const store  = useAppStore()

/** Se backTo è la rotta generica /app, usiamo la modalità corrente dello store. */
const resolvedBackTo = computed(() =>
  props.backTo === '/app' ? `/app/${store.mode}` : props.backTo
)

const dropdownOpen = ref(false)

function toggleDropdown() {
  dropdownOpen.value = !dropdownOpen.value
}

function goToProfile() {
  dropdownOpen.value = false
  router.push('/app/profile')
}

async function handleLogout() {
  dropdownOpen.value = false
  await store.logout()
  router.push('/login')
}

function onClickOutside() {
  dropdownOpen.value = false
}
</script>

<template>
  <header class="app-header">
    <!-- Variante: back button (es. ProfileView) -->
    <template v-if="variant === 'profile'">
      <button class="back-btn" @click="router.push(resolvedBackTo)">
        <span>←</span> {{ backLabel }}
      </button>
      <button class="logo-btn" @click="router.push({ name: 'home' })" aria-label="Homepage">
        <img src="/logo_uqbar.png" alt="uqbar" class="logo" />
      </button>
      <span class="header-spacer" />
    </template>

    <!-- Variante: nav links (es. DiscoveryView) -->
    <template v-else>
      <button class="logo-btn" @click="router.push({ name: 'home' })" aria-label="Homepage">
        <img src="/logo_uqbar.png" alt="uqbar" class="logo" />
      </button>
      <nav class="header-nav">
        <button
          class="nav-link"
          :class="{ active: route.name === 'dataset' }"
          @click="router.push('/dataset')"
        >
          Catalogo
        </button>
        <button
          class="nav-link"
          :class="{ active: route.name === 'algorithm' }"
          @click="router.push('/algorithm')"
        >
          Come funziona
        </button>
      </nav>
      <div class="profile-wrap">
      <button class="profile-btn" @click="toggleDropdown" aria-label="Profilo" :aria-expanded="dropdownOpen">
        <span>◎</span>
      </button>
      <!-- Dropdown -->
      <Transition name="dropdown">
        <div v-if="dropdownOpen" class="dropdown" role="menu">
          <button class="dropdown-item" @click="goToProfile" role="menuitem">
            <span class="dropdown-icon">◎</span> Profilo
          </button>
          <div class="dropdown-divider" />
          <button class="dropdown-item dropdown-item--danger" @click="handleLogout" role="menuitem">
            <span class="dropdown-icon">→</span> Esci
          </button>
        </div>
      </Transition>
      <!-- Overlay per chiudere cliccando fuori -->
      <div v-if="dropdownOpen" class="dropdown-overlay" @click="onClickOutside" />
      </div>
    </template>
  </header>
</template>

<style scoped>
.app-header {
  width: 100%;
  max-width: 520px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px 20px 0;
}

.logo-btn {
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  border-radius: 50%;
  display: block;
  transition: transform var(--transition-bounce), opacity var(--transition-fast);
}

.logo-btn:hover {
  transform: scale(1.07);
  opacity: 0.85;
}

.logo {
  width: 62px;
  height: 62px;
  border-radius: 50%;
  object-fit: cover;
  display: block;
}

/* Nav links */
.header-nav {
  display: flex;
  gap: 4px;
}
.nav-link {
  background: none;
  border: 1px solid var(--border);
  border-radius: var(--radius-full);
  padding: 8px 18px;
  font-family: var(--font-sans);
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--text-muted);
  cursor: pointer;
  letter-spacing: 0.02em;
  transition:
    color var(--transition-fast),
    border-color var(--transition-fast),
    background var(--transition-fast);
}
.nav-link:hover {
  color: var(--text-primary);
  border-color: rgba(255, 255, 255, 0.2);
  background: rgba(255, 255, 255, 0.05);
}
.nav-link.active {
  color: var(--accent);
  border-color: rgba(200, 169, 110, 0.4);
  background: var(--accent-glow);
}

/* Profile button */
.profile-btn {
  background: none;
  border: 1px solid var(--border);
  border-radius: 50%;
  width: 46px;
  height: 46px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--text-muted);
  font-size: 1.25rem;
  transition:
    color var(--transition-fast),
    border-color var(--transition-fast),
    transform var(--transition-bounce);
}
.profile-btn:hover {
  color: var(--text-primary);
  border-color: rgba(255, 255, 255, 0.25);
  transform: scale(1.1);
}

/* Wrapper relativo per ancorare il dropdown */
.profile-wrap {
  position: relative;
}

/* Dropdown menu */
.dropdown {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  min-width: 160px;
  background: var(--bg-mid, #0d0d1a);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 6px;
  z-index: 100;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
}

.dropdown-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  background: none;
  border: none;
  border-radius: 8px;
  padding: 10px 12px;
  font-family: var(--font-sans);
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--text-muted);
  cursor: pointer;
  text-align: left;
  transition: background var(--transition-fast), color var(--transition-fast);
}
.dropdown-item:hover {
  background: rgba(255, 255, 255, 0.06);
  color: var(--text-primary);
}
.dropdown-item--danger:hover {
  background: rgba(220, 80, 80, 0.1);
  color: #e07070;
}
.dropdown-icon {
  font-size: 1rem;
  opacity: 0.7;
}
.dropdown-divider {
  height: 1px;
  background: var(--border);
  margin: 4px 6px;
}

/* Overlay trasparente per chiudere cliccando fuori */
.dropdown-overlay {
  position: fixed;
  inset: 0;
  z-index: 99;
}

/* Animazione apertura dropdown */
.dropdown-enter-active,
.dropdown-leave-active {
  transition: opacity 0.15s ease, transform 0.15s ease;
}
.dropdown-enter-from,
.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.97);
}

/* Back button */
.back-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: none;
  border: none;
  color: var(--text-muted);
  font-family: var(--font-sans);
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  padding: 6px 0;
  transition: color var(--transition-fast), transform var(--transition-bounce);
}
.back-btn:hover {
  color: var(--text-primary);
  transform: translateX(-3px);
}

.header-spacer {
  width: 60px;
}
</style>
