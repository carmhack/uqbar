import { createRouter, createWebHistory } from 'vue-router'
import { useAppStore } from '@/stores/app'

// Route accessibili senza autenticazione
const PUBLIC_ROUTES = new Set(['home', 'login', 'signup', 'forgot-password', 'reset-password', 'dataset', 'algorithm'])
// Route che redirigono all'app se l'utente è già loggato
const GUEST_ONLY_ROUTES = new Set(['login', 'signup', 'forgot-password'])

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: () => ({ top: 0, behavior: 'instant' }),
  routes: [
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/LandingView.vue'),
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
    },
    {
      path: '/signup',
      name: 'signup',
      component: () => import('@/views/SignupView.vue'),
    },
    {
      path: '/forgot-password',
      name: 'forgot-password',
      component: () => import('@/views/ForgotPasswordView.vue'),
    },
    {
      path: '/reset-password',
      name: 'reset-password',
      component: () => import('@/views/ResetPasswordView.vue'),
    },
    {
      path: '/app',
      redirect: () => {
        const store = useAppStore()
        return `/app/${store.mode}`
      },
    },
    {
      path: '/app/:mode(comfort|discovery)',
      name: 'app',
      component: () => import('@/views/DiscoveryView.vue'),
    },
    {
      path: '/app/explore/:pathMatch(.*)*',
      name: 'explore',
      component: () => import('@/views/DiscoveryView.vue'),
    },
    {
      path: '/app/profile',
      name: 'profile',
      component: () => import('@/views/ProfileView.vue'),
    },
    {
      path: '/app/onboarding',
      name: 'onboarding',
      component: () => import('@/views/OnboardingView.vue'),
    },
    {
      path: '/dataset',
      name: 'dataset',
      component: () => import('@/views/DatasetView.vue'),
    },
    {
      path: '/algorithm',
      name: 'algorithm',
      component: () => import('@/views/AlgorithmView.vue'),
    },
  ],
})

router.beforeEach((to) => {
  const routeName = String(to.name)
  const store = useAppStore()
  const isAuthenticated = !!store.user

  if (!isAuthenticated && !PUBLIC_ROUTES.has(routeName)) return { name: 'login' }

  if (isAuthenticated && GUEST_ONLY_ROUTES.has(routeName)) {
    return store.onboardingComplete
      ? { name: 'app', params: { mode: store.mode } }
      : { name: 'onboarding' }
  }

  if (isAuthenticated && !PUBLIC_ROUTES.has(routeName) && to.name !== 'onboarding') {
    if (!store.onboardingComplete) return { name: 'onboarding' }
  }
})

export default router
