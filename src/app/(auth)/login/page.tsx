import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Badge } from "@/components/ui/empty-state";

export const metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Welcome back</CardTitle>
        <CardDescription>Sign in to reach your sources, chats, and practice history.</CardDescription>
      </CardHeader>

      {/* Auth is the next milestone - the form is inert until then. */}
      <form className="flex flex-col gap-4">
        <div>
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" placeholder="you@example.com" autoComplete="email" />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <Input id="password" type="password" placeholder="••••••••" autoComplete="current-password" />
        </div>
        <Button type="submit" disabled>
          Sign in
        </Button>
      </form>

      <div className="mt-4 flex items-center justify-between text-xs text-muted">
        <Badge tone="warning">Auth not wired yet</Badge>
        <Link href="/register" className="text-brand hover:underline">
          Create an account
        </Link>
      </div>
    </Card>
  );
}
