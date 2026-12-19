/** Routes de l'application */
import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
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

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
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
    </BrowserRouter>
  )
}
