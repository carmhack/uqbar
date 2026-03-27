import { createApp } from 'vue'
import { createPinia } from 'pinia'
import './assets/main.css'

import App from './App.vue'
import router from './router'
import { supabase } from '@/lib/supabase'
import { useAppStore } from '@/stores/app'

const app = createApp(App)
app.use(createPinia())

// Pre-carica sessione e profilo remoto PRIMA che il router monti.
// getSession() legge da localStorage (nessuna rete).
supabase.auth.getSession().then(async ({ data }) => {
  const store = useAppStore()
  // Seed esplicito: il guard è sincrono e legge store.user, quindi deve
  // essere già valorizzato PRIMA che il router inizi la prima navigazione.
  store.user = data.session?.user ?? null
  store.authReady = true
  if (data.session) {
    await store.loadFromSupabase(data.session.user.id)
  }
}).finally(() => {
  app.use(router)
  app.mount('#app')
})
