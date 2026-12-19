import { Link } from 'react-router-dom'
export default function NotFound() {
  return (
    <div className="card mx-auto max-w-lg p-8 text-center">
      <div className="text-5xl">🧭</div>
      <h1 className="mt-3 text-2xl font-black">Page introuvable</h1>
      <p className="mt-2 text-muted">Ce chemin n’existe pas (ou la leçon n’est pas encore rédigée).</p>
      <Link to="/" className="btn-primary mt-5">Retour au tableau de bord</Link>
    </div>
  )
}
