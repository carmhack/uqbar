<template>
  <div class="auth-page">
    <div class="auth-header">
      <img src="/logo_uqbar.png" alt="uqbar" class="auth-logo-img" />
      <span class="logo-text">uqbar</span>
      <p class="logo-sub">la mappa delle tue prossime letture</p>
    </div>

    <div class="auth-card">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
</script>

<style scoped>
.auth-page {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2rem;
  padding: 1.5rem;
}

.auth-header {
  text-align: center;
}

.auth-logo-img {
  width: 120px;
  height: 120px;
  object-fit: cover;
  border-radius: 50%;
}

.logo-text {
  display: block;
  margin-top: 1rem;
  font-family: 'Space Grotesk', sans-serif;
  font-size: 3rem;
  font-weight: 800;
  color: var(--accent);
  letter-spacing: -0.03em;
  line-height: 1;
}

.logo-sub {
  margin-top: 0.5rem;
  font-size: 1.1rem;
  color: var(--text-muted);
  letter-spacing: 0.01em;
}

.auth-card {
  width: 100%;
  max-width: 400px;
  background: var(--bg-mid);
  border: 1px solid var(--border);
  border-radius: 16px;
  padding: 2.5rem 2rem;
}
</style>
