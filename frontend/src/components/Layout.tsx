// Bendras puslapio karkasas: viršutinė juosta su prisijungusiu naudotoju ir turinio vieta.

import { useEffect, useState, type ReactNode } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, GraduationCap, LogIn, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { turiTeises, usePrisijungimas, type Role } from "@/lib/prisijungimas";

export function Layout() {
  const { naudotojas, atsijungti } = usePrisijungimas();
  const navigate = useNavigate();

  function paspaustaAtsijungti() {
    atsijungti();
    navigate("/");
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-40 border-b bg-background">
        <div className="container flex h-14 items-center justify-between gap-3">
          {/* Logotipas visada veda į pagrindinį langą */}
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="text-lg">Noodle</span>
          </Link>

          {naudotojas ? (
            <div className="flex items-center gap-2 text-sm">
              <Link to="/profilis" className="hidden hover:underline sm:inline">{naudotojas.vardas}</Link>
              <Badge variant="secondary">{naudotojas.role}</Badge>
              <Button variant="ghost" size="sm" onClick={paspaustaAtsijungti}><LogOut /> Atsijungti</Button>
            </div>
          ) : (
            <Button asChild variant="outline" size="sm"><Link to="/prisijungti"><LogIn /> Prisijungti</Link></Button>
          )}
        </div>
      </header>

      <main className="container flex-1 py-6">
        <Outlet />
      </main>

      <footer className="border-t py-4 text-center text-xs text-muted-foreground">
        IS „Noodle“ – mokymosi kursų sistema (P170B114, komanda „Noodle“)
      </footer>
    </div>
  );
}

interface PageProps {
  langas: string; // lango pavadinimas iš navigavimo plano
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode; // mygtukai dešinėje
  showBack?: boolean;
  children: ReactNode;
}

// Kiekvieno lango antraštė. Rodo ir lango («boundary» klasės) pavadinimą.
export function Page({ langas, title, subtitle, actions, showBack = true, children }: PageProps) {
  const navigate = useNavigate();
  // Ankstesniame lange atlikto veiksmo pranešimas (pvz. „Testas sėkmingai sukurtas“), perduotas grįžtant į šį langą.
  // Jis paslepiamas, kai šiame lange atliekamas kitas veiksmas (paspaudžiamas mygtukas).
  const vieta = useLocation();
  const ankstesnis = (vieta.state as { pranesimas?: string } | null)?.pranesimas;
  const [rodytiAnkstesni, setRodytiAnkstesni] = useState(true);
  useEffect(() => {
    setRodytiAnkstesni(true);
    const paslepti = (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest("button")) setRodytiAnkstesni(false);
    };
    document.addEventListener("click", paslepti, true);
    return () => document.removeEventListener("click", paslepti, true);
  }, [vieta.key]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            {showBack && (
              <Button variant="ghost" size="icon" className="h-7 w-7 -ml-1" onClick={() => navigate(-1)} aria-label="Atgal">
                <ArrowLeft />
              </Button>
            )}
            <span className="rounded border border-dashed border-primary/50 bg-primary/5 px-1.5 py-0.5 text-[11px] font-medium text-primary">
              «boundary» {langas}
            </span>
          </div>
          <h1 className="text-2xl font-semibold">{title}</h1>
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {ankstesnis && rodytiAnkstesni && <Pranesimas sekme={ankstesnis} />}
      {children}
    </div>
  );
}

// Formos laukas: pavadinimas + įvesties elementas + (nebūtinas) paaiškinimas
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium">{label}</label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

// Kortelė-nuoroda, naudojama pagrindiniame ir administravimo languose
export function MenuTile({ to, icon, title, text }: { to: string; icon: ReactNode; title: string; text: string }) {
  return (
    <Link to={to} className="group block rounded-xl border bg-card p-5 shadow-sm transition hover:border-primary/40 hover:shadow-md">
      <div className="flex items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">{icon}</span>
        <div>
          <div className="font-semibold">{title}</div>
          <div className="text-sm text-muted-foreground">{text}</div>
        </div>
      </div>
    </Link>
  );
}

// Klaidos arba sėkmės pranešimas po veiksmo
export function Pranesimas({ klaida, sekme }: { klaida?: string; sekme?: string }) {
  if (klaida) return <Alert variant="destructive"><AlertDescription>{klaida}</AlertDescription></Alert>;
  if (sekme) return <Alert variant="success"><AlertDescription>{sekme}</AlertDescription></Alert>;
  return null;
}

// Kol duomenys kraunasi – rodomas užrašas, nepavykus – klaida
export function Kraunama({ klaida }: { klaida?: string }) {
  if (klaida) return <Pranesimas klaida={klaida} />;
  return <p className="text-sm text-muted-foreground">Kraunama...</p>;
}

// Langas, kurį gali matyti nurodytos ir aukštesnės rolės naudotojai
export function TikRolems({ min, children }: { min: Role; children: ReactNode }) {
  const { role } = usePrisijungimas();
  if (turiTeises(role, min)) return <>{children}</>;
  return (
    <Alert variant="info">
      <AlertDescription>
        Šis langas skirtas: {min}{min !== "Administratorius" ? " ir aukštesnės rolės naudotojams" : ""}.{" "}
        {role === "Svečias" && <Link to="/prisijungti" className="font-medium underline">Prisijunkite</Link>}
      </AlertDescription>
    </Alert>
  );
}
