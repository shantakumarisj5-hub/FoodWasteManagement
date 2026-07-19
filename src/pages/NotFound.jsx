import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="h-screen flex flex-col justify-center items-center bg-brand-light p-4 text-center">
      <h1 className="text-9xl font-black text-slate-300">404</h1>
      <p className="text-xl text-slate-600 font-medium mt-4">Oops! This page doesn't exist.</p>
      <Link to="/" className="mt-6 px-6 py-3 bg-brand-primary text-white font-semibold rounded-xl shadow-md hover:bg-emerald-600 transition-all">
        Go Back Home
      </Link>
    </div>
  );
}