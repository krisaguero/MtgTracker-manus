import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Home } from "lucide-react";
import { Link, useLocation } from "wouter";

export default function NotFound() {
  const [, setLocation] = useLocation();

  const handleGoHome = () => {
    setLocation("/");
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background px-4 py-12 text-foreground">
      <Card className="w-full max-w-lg border-2 border-border shadow-sm">
        <CardContent className="pb-8 pt-8 text-center">
          <img
            src="/images/zine/hero-404-spilled-card-box.svg"
            alt="A spilled card box drifting through the Blind Eternities"
            width={1200}
            height={675}
            className="mx-auto mb-6 h-auto w-full border-2 border-border object-cover"
          />
          <h1 className="mb-2 text-4xl font-black">404</h1>
          <h2 className="mb-4 text-xl font-semibold">Page Not Found</h2>
          <p className="mb-8 leading-relaxed text-muted-foreground">
            Sorry, the page you are looking for doesn't exist.
            <br />
            It may have been moved or deleted.
          </p>
          <div id="not-found-button-group" className="flex flex-col justify-center gap-3 sm:flex-row">
            <Button onClick={handleGoHome} className="px-6 py-2.5">
              <Home className="mr-2 h-4 w-4" />
              Go Home
            </Button>
            <Link href="/sitemap" className="inline-flex min-h-10 items-center justify-center border border-border px-4 py-2 text-sm font-semibold hover:border-primary">
              Browse the site map
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
