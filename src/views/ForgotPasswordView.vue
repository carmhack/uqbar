<template>
  <AuthCard>
    <form class="auth-form" @submit.prevent="handleSubmit">
      <h2 class="form-title">Password dimenticata?</h2>
      <p class="form-desc">
        Inserisci la tua email e ti mandiamo un link per reimpostare la password.
      </p>

      <div class="field">
        <label for="email">Email</label>
        <input
          id="email"
          v-model="email"
          type="email"
          autocomplete="email"
          placeholder="tu@esempio.com"
          required
          :disabled="loading || !!successMsg"
        />
      </div>

      <p v-if="errorMsg" class="error-msg" role="alert">{{ errorMsg }}</p>
      <p v-if="successMsg" class="success-msg" role="status">{{ successMsg }}</p>

      <button type="submit" class="submit-btn" :disabled="loading || !!successMsg">
        <span v-if="loading" class="spinner" />
        <span v-else>Invia link di recupero</span>
      </button>

      <p class="form-footer">
        <RouterLink :to="{ name: 'login' }">← Torna al login</RouterLink>
      </p>
    </form>
  </AuthCard>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { supabase } from '@/lib/supabase'
import AuthCard from '@/components/AuthCard.vue'

const email    = ref('')
const loading  = ref(false)
const errorMsg = ref('')
const successMsg = ref('')

async function handleSubmit() {
  errorMsg.value   = ''
  successMsg.value = ''
  loading.value    = true
  try {
    const { error } = await supabase.auth.resetPasswordForEmail(email.value, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    if (error) {
      errorMsg.value = translateError(error.message)
      return
    }
    successMsg.value = 'Email inviata! Controlla la casella di posta e segui il link.'
  } finally {
    loading.value = false
  }
}

function translateError(msg: string): string {
  if (msg.includes('Unable to validate email')) return 'Indirizzo email non valido.'
  if (msg.includes('Email rate limit exceeded')) return 'Troppi tentativi. Riprova tra qualche minuto.'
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
  color: #7ec89e;
  background: rgba(126, 200, 158, 0.1);
  border: 1px solid rgba(126, 200, 158, 0.25);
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
