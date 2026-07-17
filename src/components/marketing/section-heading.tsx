import { Reveal } from "@/components/marketing/reveal";
import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  as: Heading = "h2",
  className,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "center" | "left";
  as?: "h1" | "h2";
  className?: string;
}) {
  return (
    <Reveal>
      <div
        className={cn(
          align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl",
          className,
        )}
      >
        <p className="text-sm font-semibold text-primary">{eyebrow}</p>
        <Heading className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
          {title}
        </Heading>
        {description && (
          <p className="mt-3 text-muted-foreground">{description}</p>
        )}
      </div>
    </Reveal>
  );
}
