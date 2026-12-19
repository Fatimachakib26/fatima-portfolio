import { createContext, useContext } from 'react'
import type { LoadedLesson } from '@/lib/types'

/** Donne aux composants MDX (Exercise, Formule…) l'accès aux exports de la leçon */
export const LessonContext = createContext<LoadedLesson | null>(null)
export const useLesson = () => useContext(LessonContext)
