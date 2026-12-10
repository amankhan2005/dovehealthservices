import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <span className="eyebrow">Page not found</span>
      <h1 className="h-display text-[2rem]">We couldn't find that page.</h1>
      <Link to="/survey" className="btn btn-primary mt-8">
        Go to the surveys
      </Link>
    </div>
  );
}
