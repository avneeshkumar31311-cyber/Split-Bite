import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="max-w-md mx-auto mt-16 bg-white rounded-2xl border border-[#EFECE6] p-8 text-center space-y-4">
      <p className="text-4xl font-extrabold text-brand-600">404</p>
      <h1 className="text-xl font-bold">Page not found</h1>
      <p className="text-sm text-stone-500">
        The page or room you&apos;re looking for doesn&apos;t exist.
      </p>
      <Link
        to="/"
        className="inline-block px-5 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700"
      >
        Go Home
      </Link>
    </div>
  );
}
