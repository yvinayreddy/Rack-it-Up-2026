import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/empty-state";

export const metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Create your workspace</CardTitle>
        <CardDescription>Bring your material in, then practise until it sticks.</CardDescription>
      </CardHeader>

      <form className="flex flex-col gap-4">
        <div>
          <Label htmlFor="name">Name</Label>
          <Input id="name" placeholder="Ada Lovelace" autoComplete="name" />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" placeholder="you@example.com" autoComplete="email" />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" placeholder="At least 8 characters" autoComplete="new-password" />
        </div>
        <Button type="submit" disabled>
          Create account
        </Button>
      </form>

      <div className="mt-4 flex items-center justify-between text-xs text-muted">
        <Badge tone="warning">Auth not wired yet</Badge>
        <Link href="/login" className="text-brand hover:underline">
          I already have an account
        </Link>
      </div>
    </Card>
  );
}
