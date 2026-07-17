function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function WelcomeBanner({
  name,
  companyName,
}: {
  name: string;
  companyName: string;
}) {
  const today = new Date().toLocaleDateString("en", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="relative overflow-hidden rounded-xl border bg-card p-6 shadow-sm">
      <div className="absolute inset-0 -z-0 bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-blue-500/10 via-transparent to-transparent" />
      <div className="relative">
        <p className="text-sm text-muted-foreground">{today}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          {greeting()}, {name.split(" ")[0]}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {companyName} — here&apos;s where things stand.
        </p>
      </div>
    </div>
  );
}
