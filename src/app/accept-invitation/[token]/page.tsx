import type { Metadata } from "next";
import { Building2 } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getSession } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { AcceptInvitationButton } from "@/modules/members/components/accept-invitation-button";

export const metadata: Metadata = { title: "Accept invitation" };

export default async function AcceptInvitationPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const [session, invitation] = await Promise.all([
    getSession(),
    prisma.invitation.findUnique({
      where: { token },
      include: {
        company: { select: { name: true, status: true } },
        role: { select: { name: true } },
        invitedBy: { select: { name: true } },
      },
    }),
  ]);

  const invalid =
    !invitation ||
    invitation.status !== "PENDING" ||
    invitation.expiresAt < new Date() ||
    invitation.company.status !== "ACTIVE";

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-8 p-6">
      <div className="flex items-center gap-2 text-lg font-semibold">
        <div className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
          <Building2 className="size-5" />
        </div>
        Estate ERP
      </div>
      <Card className="w-full max-w-sm">
        {invalid ? (
          <CardHeader>
            <CardTitle>Invitation not valid</CardTitle>
            <CardDescription>
              This invitation link is invalid, expired, or has already been
              used. Ask your administrator to send a new one.
            </CardDescription>
          </CardHeader>
        ) : (
          <>
            <CardHeader>
              <CardTitle>Join {invitation.company.name}</CardTitle>
              <CardDescription>
                {invitation.invitedBy.name} invited you (
                {invitation.email}) to join as{" "}
                <span className="font-medium text-foreground">
                  {invitation.role.name}
                </span>
                .
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {session ? (
                <AcceptInvitationButton
                  token={token}
                  companyName={invitation.company.name}
                />
              ) : (
                <>
                  <p className="text-sm text-muted-foreground">
                    Sign in or create an account with{" "}
                    <span className="font-medium text-foreground">
                      {invitation.email}
                    </span>{" "}
                    to accept.
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <Button asChild variant="outline">
                      <Link
                        href={`/sign-in?callbackUrl=/accept-invitation/${token}`}
                      >
                        Sign in
                      </Link>
                    </Button>
                    <Button asChild>
                      <Link
                        href={`/sign-up?callbackUrl=/accept-invitation/${token}`}
                      >
                        Create account
                      </Link>
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </>
        )}
      </Card>
    </main>
  );
}
