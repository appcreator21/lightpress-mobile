import { Link } from "@tanstack/react-router";
import { ThemeToggle } from "@/components/ThemeToggle";

function Wordmark() {
  return (
    <Link to="/" className="group flex items-center gap-2.5">
      <img 
        src="/favicon.ico" 
        alt="Lightpress Logo" 
        className="h-8 w-8 transition-transform duration-300 group-hover:scale-95" 
      />
      <span className="font-display text-[17px] font-bold tracking-tight">
        Light<span className="text-primary">press</span>
      </span>
    </Link>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6">
        <Wordmark />
        <div className="flex items-center gap-1 sm:gap-3">
          <nav className="hidden items-center gap-1 text-sm font-medium text-muted-foreground sm:flex">
            <Link
              to="/privacy-policy"
              className="rounded-full px-3 py-1.5 transition-colors hover:bg-secondary hover:text-foreground"
            >
              Privacy
            </Link>
            <Link
              to="/terms-of-service"
              className="rounded-full px-3 py-1.5 transition-colors hover:bg-secondary hover:text-foreground"
            >
              Terms
            </Link>
          </nav>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-10 text-sm text-muted-foreground sm:flex-row sm:px-6">
        <div className="flex flex-col items-center gap-2 sm:items-start">
          <Wordmark />
          <p>© {new Date().getFullYear()} Lightpress. Everything runs on your device.</p>
        </div>
        <div className="flex gap-5">
          <Link to="/privacy-policy" className="transition-colors hover:text-foreground">
            Privacy Policy
          </Link>
          <Link to="/terms-of-service" className="transition-colors hover:text-foreground">
            Terms of Service
          </Link>
        </div>
      </div>
    </footer>
  );
}