import { MotionConfig } from 'motion/react'
import { useSyncExternalStore } from 'react'
import { RouterProvider } from 'react-router-dom'

import { getUrlLanguage } from '@/data/seo'
import { LangProvider } from '@/i18n'
import { router } from '@/routes'

const readRouteSearch = () => router.state.location.search

export default function App() {
  const search = useSyncExternalStore(router.subscribe, readRouteSearch)
  return (
    <LangProvider urlLanguage={getUrlLanguage(search)}>
      {/* reducedMotion="user" disables transform animations for people who asked the OS for less motion */}
      <MotionConfig reducedMotion="user">
        <RouterProvider router={router} />
      </MotionConfig>
    </LangProvider>
  )
}
