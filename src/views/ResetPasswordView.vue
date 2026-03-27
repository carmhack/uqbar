<template>
  <AuthCard>
    <!-- Nessuna sessione attiva: link scaduto o navigazione diretta -->
    <div v-if="!store.user" class="auth-form">
      <h2 class="form-title">Link non valido</h2>
      <p class="form-desc">Il link di recupero è scaduto o non valido. Richiedine uno nuovo.</p>
      <RouterLink :to="{ name: 'forgot-password' }" class="submit-btn submit-link">
        Richiedi nuovo link
      </RouterLink>
      <p class="form-footer">
        <RouterLink :to="{ name: 'login' }">← Torna al login</RouterLink>
      </p>
    </div>

    <!-- Sessione recovery attiva: mostra il form -->
    <form v-else class="auth-form" @submit.prevent="handleSubmit">
      <h2 class="form-title">Nuova password</h2>

      <div class="field">
        <label for="password">Nuova password</label>
        <div class="input-wrap">
          <input
            id="password"
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="new-password"
            placeholder="••••••••"
            required
            minlength="6"
            :disabled="loading"
          />
          <button
            type="button"
            class="eye-btn"
            @click="showPassword = !showPassword"
            :aria-label="showPassword ? 'Nascondi password' : 'Mostra password'"
          >
            <span v-if="showPassword">🐵</span>
            <span v-else>🙈</span>
          </button>
        </div>
      </div>

      <div class="field">
        <label for="confirm">Conferma password</label>
        <input
          id="confirm"
          v-model="confirm"
          :type="showPassword ? 'text' : 'password'"
          autocomplete="new-password"
          placeholder="••••••••"
          required
          minlength="6"
          :disabled="loading"
        />
      </div>

      <p v-if="errorMsg" class="error-msg" role="alert">{{ errorMsg }}</p>

      <button type="submit" class="submit-btn" :disabled="loading">
        <span v-if="loading" class="spinner" />
        <span v-else>Imposta password</span>
      </button>
    </form>
  </AuthCard>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { supabase } from '@/lib/supabase'
import { useAppStore } from '@/stores/app'
import AuthCard from '@/components/AuthCard.vue'

const router  = useRouter()
const store   = useAppStore()

const password    = ref('')
const confirm     = ref('')
const showPassword = ref(false)
const loading     = ref(false)
const errorMsg    = ref('')

async function handleSubmit() {
  errorMsg.value = ''

  if (password.value !== confirm.value) {
    errorMsg.value = 'Le password non coincidono.'
    return
  }

  loading.value = true
  try {
    const { error } = await supabase.auth.updateUser({ password: password.value })
    if (error) {
      errorMsg.value = translateError(error.message)
      return
    }
    // Chiude la sessione di recovery e porta al login con messaggio di conferma
    await store.logout()
    router.push({ name: 'login', query: { reset: '1' } })
  } finally {
    loading.value = false
  }
}

function translateError(msg: string): string {
  if (msg.includes('Password should be at least')) return 'La password deve essere di almeno 6 caratteri.'
  if (msg.includes('same password')) return 'La nuova password deve essere diversa da quella attuale.'
  return 'Qualcosa è andato storto. Riprova.'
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

.form-desc {
  font-size: 0.88rem;
  color: var(--text-muted);
  line-height: 1.5;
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
.field input:focus        { border-color: var(--accent); }
.field input:disabled     { opacity: 0.5; cursor: not-allowed; }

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
  text-decoration: none;
}

.submit-btn:hover:not(:disabled) { background: var(--accent-bright); }
.submit-btn:disabled              { opacity: 0.6; cursor: not-allowed; }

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
</style>
