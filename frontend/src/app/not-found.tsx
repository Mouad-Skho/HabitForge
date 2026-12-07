import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="grid min-h-screen place-items-center bg-slate-50 px-4 text-center">
      <div>
        <p className="text-5xl font-bold text-indigo-600">404</p>
        <p className="mt-2 text-slate-600">Cette page n'existe pas.</p>
        <Link
          to="/"
          className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          Retour à l'accueil
        </Link>
      </div>
    </div>
  );
}
