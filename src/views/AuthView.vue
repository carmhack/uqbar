<template>
  <div class="auth-page">
    <div class="auth-card">
      <div class="auth-logo">
        <span class="logo-text">uqbar</span>
        <p class="logo-sub">la mappa delle tue prossime letture</p>
      </div>

      <div class="auth-tabs">
        <RouterLink
          class="tab-btn"
          :class="{ active: isLogin }"
          :to="{ name: 'login' }"
        >Accedi</RouterLink>
        <RouterLink
          class="tab-btn"
          :class="{ active: !isLogin }"
          :to="{ name: 'signup' }"
        >Registrati</RouterLink>
      </div>

      <form class="auth-form" @submit.prevent="handleSubmit">
        <div class="field">
          <label for="email">Email</label>
          <input
            id="email"
            v-model="email"
            type="email"
            autocomplete="email"
            placeholder="tu@esempio.com"
            required
            :disabled="loading"
          />
        </div>

        <div class="field">
          <label for="password">Password</label>
          <input
            id="password"
            v-model="password"
            type="password"
            autocomplete="current-password"
            placeholder="••••••••"
            required
            minlength="6"
            :disabled="loading"
          />
        </div>

        <p v-if="errorMsg" class="error-msg" role="alert">{{ errorMsg }}</p>
        <p v-if="successMsg" class="success-msg" role="status">{{ successMsg }}</p>

        <button type="submit" class="submit-btn" :disabled="loading">
          <span v-if="loading" class="spinner" />
          <span v-else>{{ isLogin ? 'Accedi' : 'Crea account' }}</span>
        </button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { supabase } from '@/lib/supabase'
import { useAppStore } from '@/stores/app'

const router = useRouter()
const route = useRoute()

const isLogin = computed(() => route.name === 'login')

const email = ref('')
const password = ref('')
const loading = ref(false)
const errorMsg = ref('')
const successMsg = ref('')

// Pulisce i messaggi quando si cambia tab
watch(isLogin, () => {
  errorMsg.value = ''
  successMsg.value = ''
  email.value = ''
  password.value = ''
})

async function handleSubmit() {
  errorMsg.value = ''
  successMsg.value = ''
  loading.value = true

  try {
    if (isLogin.value) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.value,
        password: password.value,
      })
      if (error) {
        errorMsg.value = translateError(error.message)
        return
      }
      const store = useAppStore()
      if (data.session) {
        await store.loadFromSupabase(data.session.user.id)
      }
      router.push(store.onboardingComplete
        ? { name: 'app', params: { mode: store.mode } }
        : { name: 'onboarding' }
      )
    } else {
      const { error } = await supabase.auth.signUp({
        email: email.value,
        password: password.value,
      })
      if (error) {
        errorMsg.value = translateError(error.message)
        return
      }
      successMsg.value = 'Account creato! Controlla la tua email per confermare il profilo.'
    }
  } finally {
    loading.value = false
  }
}

/** Traduce i messaggi di errore Supabase in italiano. */
function translateError(msg: string): string {
  if (msg.includes('Invalid login credentials')) return 'Email o password non corretti.'
  if (msg.includes('Email not confirmed')) return 'Devi confermare la tua email prima di accedere.'
  if (msg.includes('User already registered')) return 'Questo indirizzo email è già registrato.'
  if (msg.includes('Password should be at least')) return 'La password deve essere di almeno 6 caratteri.'
  if (msg.includes('Unable to validate email')) return 'Indirizzo email non valido.'
  return msg
}
</script>

<style scoped>
.auth-page {
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--bg-deep);
  padding: 1.5rem;
}

.auth-card {
  width: 100%;
  max-width: 400px;
  background: var(--bg-mid);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 2.5rem 2rem;
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.auth-logo {
  text-align: center;
}

.logo-text {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 2rem;
  font-weight: 800;
  color: var(--accent);
  letter-spacing: -0.03em;
}

.logo-sub {
  margin-top: 0.25rem;
  font-size: 0.85rem;
  color: var(--text-muted);
}

.auth-tabs {
  display: flex;
  border: 1px solid var(--border);
  border-radius: 8px;
  overflow: hidden;
}

.tab-btn {
  flex: 1;
  padding: 0.6rem;
  background: transparent;
  color: var(--text-muted);
  border: none;
  cursor: pointer;
  font-size: 0.9rem;
  font-family: 'Space Grotesk', sans-serif;
  transition: background 0.15s, color 0.15s;
  text-decoration: none;
  text-align: center;
}

.tab-btn.active {
  background: var(--bg-surface-active);
  color: var(--text-primary);
}

.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.field label {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.field input {
  background: var(--bg-surface);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 0.65rem 0.85rem;
  color: var(--text-primary);
  font-size: 0.95rem;
  font-family: 'Inter', sans-serif;
  outline: none;
  transition: border-color 0.15s;
}

.field input::placeholder {
  color: var(--text-faint);
}

.field input:focus {
  border-color: var(--accent);
}

.field input:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.error-msg {
  font-size: 0.85rem;
  color: #e07070;
  background: rgba(224, 112, 112, 0.1);
  border: 1px solid rgba(224, 112, 112, 0.25);
  border-radius: 8px;
  padding: 0.6rem 0.85rem;
}

.success-msg {
  font-size: 0.85rem;
  color: #70c07e;
  background: rgba(112, 192, 126, 0.1);
  border: 1px solid rgba(112, 192, 126, 0.25);
  border-radius: 8px;
  padding: 0.6rem 0.85rem;
}

.submit-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 46px;
  background: var(--accent);
  color: #08080f;
  border: none;
  border-radius: 10px;
  font-size: 0.95rem;
  font-weight: 700;
  font-family: 'Space Grotesk', sans-serif;
  cursor: pointer;
  transition: background 0.15s, opacity 0.15s;
}

.submit-btn:hover:not(:disabled) {
  background: var(--accent-bright);
}

.submit-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.spinner {
  width: 18px;
  height: 18px;
  border: 2px solid rgba(8, 8, 15, 0.3);
  border-top-color: #08080f;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
