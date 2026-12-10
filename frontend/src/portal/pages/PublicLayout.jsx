import { Link, Outlet } from "react-router-dom";
import Logo from "../components/Logo";

export default function PublicLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>
      <header className="relative z-30 border-b border-line/70 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-18 max-w-5xl items-center justify-between px-5 sm:h-20 sm:px-8">
          <Link to="/survey" aria-label="Dove Health Feedback — home">
            <Logo className="h-10 w-auto sm:h-12" />
          </Link>
          <nav className="flex items-center gap-5 text-[14px] font-medium">
            <Link to="/survey/privacy" className="rounded-full px-3 py-1.5 text-ink-2 transition-colors hover:bg-[#eef3f8] hover:text-brand">
              Privacy
            </Link>
          </nav>
        </div>
      </header>
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-line bg-paper">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-5 py-8 text-[13px] text-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© {new Date().getFullYear()} Dove Healthcare Services, LLC · Baltimore, MD</p>
          <p>
            In crisis? Call or text <strong className="text-ink">988</strong>. In an emergency, call <strong className="text-ink">911</strong>.
          </p>
        </div>
      </footer>
    </div>
  );
}
