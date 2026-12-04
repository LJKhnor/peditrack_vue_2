import { createRouter, createWebHistory } from 'vue-router'
import { routeRedirect } from '../middlewares/auth.js'
import HomeView from '../views/HomeView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/Login.vue')
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('../views/RegisterView.vue')
    },
    {
      path: '/term_and_condition',
      name: 'term_and_condition',
      component: () => import('../views/TermAndConditionView.vue')
    },
    {
      path: '/privacy_policy',
      name: 'privacy_policy',
      component: () => import('../views/PrivacyPolicyView.vue')
    },
    {
      path: '/pricing',
      name: 'pricing',
      component: () => import('../views/PricingView.vue')
    },
    {
      path: '/update',
      name: 'update',
      component: () => import('../views/EditUserAccountView.vue'),
      meta: {
        requiresAuth: true
      }
    },
    // RDV-DESACTIVE : à réactiver avec la prise de rendez-vous
    // {
    //   path: '/appointment',
    //   name: 'appointment',
    //   component: () => import('../views/AppointmentView.vue'),
    //   meta: {
    //     requiresAuth: true // Add meta field to indicate protected route
    //   }
    // },
    {
      path: '/patient',
      name: 'patient',
      // route level code-splitting
      // this generates a separate chunk (About.[hash].js) for this route
      // which is lazy-loaded when the route is visited.
      component: () => import('../views/PatientView.vue'),
      meta: {
        requiresAuth: true // Add meta field to indicate protected route
      }
    },
    {
      path: '/data',
      name: 'data',
      // route level code-splitting
      // this generates a separate chunk (About.[hash].js) for this route
      // which is lazy-loaded when the route is visited.
      component: () => import('../views/DataView.vue'),
      meta: {
        requiresAuth: true // Add meta field to indicate protected route
      }
    },
    {
      path: '/map',
      name: 'map',
      // route level code-splitting
      // this generates a separate chunk (About.[hash].js) for this route
      // which is lazy-loaded when the route is visited.
      component: () => import('../views/MapView.vue'),
      meta: {
        requiresAuth: true // Add meta field to indicate protected route
      }
    },
    {
      path: '/stats',
      name: 'stats',
      component: () => import('../views/StatsView.vue'),
      meta: {
        requiresAuth: true
      }
    },
    {
      path: '/admin',
      name: 'admin',
      component: () => import('../views/AdminView.vue'),
      meta: {
        requiresAuth: true,
        requiresAdmin: true
      }
    }
  ]
})

// Non connecté → /login ; page d'administration sans le rôle ADMIN → accueil
router.beforeEach((to, from, next) => {
  const redirect = routeRedirect(to.meta)
  if (redirect) {
    next(redirect)
  } else {
    next()
  }
})

export default router
