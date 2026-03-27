<template>
  <AuthCard>
    <form class="auth-form" @submit.prevent="handleSubmit">
      <h2 class="form-title">Entra</h2>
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
        <div class="input-wrap">
          <input
            id="password"
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
            placeholder="••••••••"
            required
            minlength="6"
            :disabled="loading"
          />
          <button type="button" class="eye-btn" @click="showPassword = !showPassword" :aria-label="showPassword ? 'Nascondi password' : 'Mostra password'">
            <span v-if="showPassword">🐵</span>
            <span v-else>🙈</span>
          </button>
        </div>
      </div>

      <p class="forgot-link">
        <RouterLink :to="{ name: 'forgot-password' }">Ho dimenticato la password</RouterLink>
      </p>

      <p v-if="errorMsg" class="error-msg" role="alert">{{ errorMsg }}</p>
      <p v-if="resetSuccess" class="success-msg" role="status">Password aggiornata. Ora puoi accedere.</p>

      <button type="submit" class="submit-btn" :disabled="loading">
        <span v-if="loading" class="spinner" />
        <span v-else>Accedi</span>
      </button>

      <p class="form-footer">
        Non hai un account?
        <RouterLink :to="{ name: 'signup' }">Registrati</RouterLink>
      </p>
    </form>
  </AuthCard>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { supabase } from '@/lib/supabase'
import { useAppStore } from '@/stores/app'
import AuthCard from '@/components/AuthCard.vue'

const router = useRouter()
const route  = useRoute()

const resetSuccess = computed(() => route.query.reset === '1')

const email = ref('')
const password = ref('')
const showPassword = ref(false)
const loading = ref(false)
const errorMsg = ref('')

async function handleSubmit() {
  errorMsg.value = ''
  loading.value = true
  try {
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
  } finally {
    loading.value = false
  }
}

function translateError(msg: string): string {
  if (msg.includes('Invalid login credentials')) return 'Email o password non corretti.'
  if (msg.includes('Email not confirmed')) return 'Devi confermare la tua email prima di accedere.'
  if (msg.includes('Unable to validate email')) return 'Indirizzo email non valido.'
  return msg
}
</script>

<style scoped>
.auth-form {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}

.form-title {
  font-family: 'Space Grotesk', sans-serif;
  font-size: 1.4rem;
  font-weight: 700;
  color: var(--text-primary);
  margin: 0;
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

.field input::placeholder { color: var(--text-faint); }
.field input:focus { border-color: var(--accent); }
.field input:disabled { opacity: 0.5; cursor: not-allowed; }

.input-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.input-wrap input {
  width: 100%;
  padding-right: 2.8rem;
}

.eye-btn {
  position: absolute;
  right: 0.65rem;
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1rem;
  line-height: 1;
  padding: 0;
  opacity: 0.6;
  transition: opacity 0.15s;
}

.eye-btn:hover { opacity: 1; }

.error-msg {
  font-size: 0.85rem;
  color: #e07070;
  background: rgba(224, 112, 112, 0.1);
  border: 1px solid rgba(224, 112, 112, 0.25);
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

.submit-btn:hover:not(:disabled) { background: var(--accent-bright); }
.submit-btn:disabled { opacity: 0.6; cursor: not-allowed; }

.spinner {
  width: 18px;
  height: 18px;
  border: 2px solid rgba(8, 8, 15, 0.3);
  border-top-color: #08080f;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
}

@keyframes spin { to { transform: rotate(360deg); } }

.form-footer {
  text-align: center;
  font-size: 0.85rem;
  color: var(--text-muted);
}

.form-footer a {
  color: var(--accent);
  text-decoration: none;
}

.form-footer a:hover { text-decoration: underline; }

.forgot-link {
  text-align: right;
  font-size: 0.8rem;
  color: var(--text-muted);
  margin-top: -0.5rem;
}

.forgot-link a {
  color: var(--text-muted);
  text-decoration: none;
}

.forgot-link a:hover {
  color: var(--accent);
}

.success-msg {
  font-size: 0.85rem;
  color: #7ec89e;
  background: rgba(126, 200, 158, 0.1);
  border: 1px solid rgba(126, 200, 158, 0.25);
  border-radius: 8px;
  padding: 0.6rem 0.85rem;
}
</style>
