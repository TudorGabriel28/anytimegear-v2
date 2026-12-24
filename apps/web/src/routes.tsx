import type { ComponentType } from 'react'
import type { RouteObject } from 'react-router'
import { RequireAuth } from './auth/session.tsx'
import { importWithRetry } from './lazy.ts'
import { Layout } from './shell/Layout.tsx'
import { RouteError } from './shell/RouteError.tsx'
import { Skeleton } from './ui/States.tsx'

type Page = () => Promise<{ default: ComponentType }>

const page = (path: string, load: Page): RouteObject => ({
  path,
  lazy: async () => ({ Component: (await importWithRetry(load)).default }),
})

const guarded = (path: string, load: Page, role?: 'staff'): RouteObject => ({
  path,
  lazy: async () => {
    const Component = (await importWithRetry(load)).default
    return { Component: () => <RequireAuth role={role}><Component /></RequireAuth> }
  },
})

export const routes: RouteObject[] = [
  {
    path: '/',
    Component: Layout,
    ErrorBoundary: RouteError,
    HydrateFallback: () => <div className="wrap page"><Skeleton height={320} /></div>,
    children: [
      {
        ErrorBoundary: RouteError,
        children: [
          { index: true, lazy: async () => ({ Component: (await importWithRetry(() => import('./pages/Home.tsx'))).default }) },
          page('gear', () => import('./pages/Gear.tsx')),
          page('gear/:slug', () => import('./pages/Product.tsx')),
          page('bag', () => import('./pages/Bag.tsx')),
          guarded('reserved/:id', () => import('./pages/Reserved.tsx')),
          page('about', () => import('./pages/About.tsx')),
          page('sign-in', () => import('./pages/account/SignIn.tsx')),
          page('sign-up', () => import('./pages/account/SignUp.tsx')),
          guarded('rentals', () => import('./pages/account/Rentals.tsx')),
          guarded('staff', () => import('./pages/staff/Orders.tsx'), 'staff'),
          guarded('staff/products', () => import('./pages/staff/Products.tsx'), 'staff'),
          guarded('staff/products/new', () => import('./pages/staff/ProductNew.tsx'), 'staff'),
          guarded('staff/products/:id', () => import('./pages/staff/ProductEdit.tsx'), 'staff'),
          guarded('staff/categories', () => import('./pages/staff/Categories.tsx'), 'staff'),
          page('*', () => import('./pages/NotFound.tsx')),
        ],
      },
    ],
  },
]
