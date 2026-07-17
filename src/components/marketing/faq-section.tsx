import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Reveal } from "@/components/marketing/reveal";
import { SectionHeading } from "@/components/marketing/section-heading";

const FAQS = [
  {
    question: "How does publishing a property work?",
    answer:
      "Inside the ERP, open any unit and choose \"Publish to website.\" It generates a public page immediately and lists it on the public site. Unpublishing removes it just as fast.",
  },
  {
    question: "Do tenants and owners need a separate product?",
    answer:
      "No. Inviting a tenant, owner, or vendor to their portal is a couple of clicks from their contact record — no extra software, no extra cost for portal seats.",
  },
  {
    question: "Can I customize who sees what?",
    answer:
      "Yes — every role's permissions are editable per company, from a single Agent's access to full Company Owner control, down to individual actions like \"approve expense\" or \"publish listing.\"",
  },
  {
    question: "Is our data isolated from other companies?",
    answer:
      "Yes. All operational data is strictly isolated per company. The only thing shared across companies is what you explicitly publish to the public listing site.",
  },
  {
    question: "Can I try it before committing?",
    answer:
      "Every new company starts on a trial with the full feature set — no separate demo environment or limited feature set to work around.",
  },
];

export function FaqSection() {
  return (
    <section className="border-t border-border/60 bg-muted/20">
      <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:px-8">
        <SectionHeading eyebrow="FAQ" title="Frequently asked questions" />
        <Reveal delay={100}>
          <Accordion type="single" collapsible className="mt-8">
            {FAQS.map((faq) => (
              <AccordionItem key={faq.question} value={faq.question}>
                <AccordionTrigger>{faq.question}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">
                  {faq.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </div>
    </section>
  );
}
