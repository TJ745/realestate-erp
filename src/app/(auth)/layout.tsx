import { Building2 } from "lucide-react";

export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="theme-public relative flex min-h-svh flex-col items-center justify-center gap-8 overflow-hidden bg-background p-6 text-foreground">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-transparent to-transparent" />
      <div className="flex items-center gap-2 text-lg font-semibold">
        <div className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Building2 className="size-5" />
        </div>
        Estate ERP
      </div>
      <div className="w-full max-w-sm">{children}</div>
    </main>
  );
}
