import { FileText, Target, UserPlus, Wrench } from "lucide-react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ContactDialog } from "@/modules/crm/components/contact-dialog";
import { LeadDialog } from "@/modules/crm/components/lead-dialog";
import { ACCENT, type ColorKey } from "@/lib/module-colors";
import { cn } from "@/lib/utils";
import type { ContactOption, MemberOption } from "@/modules/crm/types";

function Tile({ icon: Icon, label, color }: { icon: LucideIcon; label: string; color: ColorKey }) {
  const accent = ACCENT[color];
  return (
    <>
      <div className={cn("flex size-9 items-center justify-center rounded-lg", accent.iconBg)}>
        <Icon className={cn("size-4.5", accent.icon)} />
      </div>
      <span className="text-sm font-medium">{label}</span>
    </>
  );
}

const tileButtonClass = "h-auto w-full flex-col items-center gap-2 py-4";

export function QuickActions({
  members,
  branches,
  contacts,
  canCreateContact,
  canCreateLead,
  canCreateTicket,
  canCreateInvoice,
}: {
  members: MemberOption[];
  branches: { id: string; name: string }[];
  contacts: ContactOption[];
  canCreateContact: boolean;
  canCreateLead: boolean;
  canCreateTicket: boolean;
  canCreateInvoice: boolean;
}) {
  if (!canCreateContact && !canCreateLead && !canCreateTicket && !canCreateInvoice) {
    return null;
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {canCreateContact && (
        <ContactDialog
          members={members}
          branches={branches}
          trigger={
            <Button variant="outline" className={tileButtonClass}>
              <Tile icon={UserPlus} label="New Contact" color="cyan" />
            </Button>
          }
        />
      )}
      {canCreateLead && (
        <LeadDialog
          contacts={contacts}
          members={members}
          trigger={
            <Button variant="outline" className={tileButtonClass}>
              <Tile icon={Target} label="New Lead" color="cyan" />
            </Button>
          }
        />
      )}
      {canCreateTicket && (
        <Button variant="outline" className={tileButtonClass} asChild>
          <Link href="/maintenance">
            <Tile icon={Wrench} label="New Ticket" color="red" />
          </Link>
        </Button>
      )}
      {canCreateInvoice && (
        <Button variant="outline" className={tileButtonClass} asChild>
          <Link href="/accounting/invoices">
            <Tile icon={FileText} label="New Invoice" color="green" />
          </Link>
        </Button>
      )}
    </div>
  );
}
