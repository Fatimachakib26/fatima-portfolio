/** Routes de l'application */
import { lazy, Suspense, type ReactNode } from 'react'
import { BrowserRouter, MemoryRouter, Route, Routes } from 'react-router-dom'
import { Shell } from '@/components/layout/Shell'
import { Loading } from '@/components/ui/ui'
import Dashboard from '@/pages/Dashboard'

// Les pages secondaires sont chargées à la demande (bundle initial plus léger)
const SubjectPage = lazy(() => import('@/pages/Subject'))
const LessonPage = lazy(() => import('@/pages/Lesson'))
const Revision = lazy(() => import('@/pages/Revision'))
const Formulaire = lazy(() => import('@/pages/Formulaire'))
const Glossaire = lazy(() => import('@/pages/Glossaire'))
const Labo = lazy(() => import('@/pages/Labo'))
const Entretiens = lazy(() => import('@/pages/Entretiens'))
const NotFound = lazy(() => import('@/pages/NotFound'))

// VITE_ROUTER=memory : routage interne (page hébergée dans un cadre, sans réécriture d'URL possible)
const Router = ({ children }: { children: ReactNode }) =>
  import.meta.env.VITE_ROUTER === 'memory'
    ? <MemoryRouter>{children}</MemoryRouter>
    : <BrowserRouter basename={import.meta.env.BASE_URL}>{children}</BrowserRouter>

export default function App() {
  return (
    <Router>
      <Shell>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/matiere/:subjectId" element={<SubjectPage />} />
            <Route path="/matiere/:subjectId/:slug" element={<LessonPage />} />
            <Route path="/revision" element={<Revision />} />
            <Route path="/formulaire" element={<Formulaire />} />
            <Route path="/glossaire" element={<Glossaire />} />
            <Route path="/labo" element={<Labo />} />
            <Route path="/entretiens" element={<Entretiens />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </Shell>
    </Router>
  )
}
