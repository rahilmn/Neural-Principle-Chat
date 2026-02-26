import { useState, useEffect } from "react";
import { useLocation, Redirect } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Network, Mail, Lock, User, ArrowRight, KeyRound } from "lucide-react";
import { useAuth } from "@/lib/auth";

type AuthMode = "login" | "signup" | "otp-send" | "otp-verify";

export default function AuthPage() {
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const { refetch, isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return <Redirect to="/workbench" />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        if (password !== confirmPassword) {
          toast({ title: "Error", description: "Passwords don't match", variant: "destructive" });
          setLoading(false);
          return;
        }
        const res = await fetch("/api/auth/signup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ email, password, displayName }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message);
        toast({ title: "Account created" });
        await refetch();
      } else if (mode === "login") {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message);
        toast({ title: "Logged in" });
        await refetch();
      } else if (mode === "otp-send") {
        const res = await fetch("/api/auth/otp/send", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message);
        toast({ title: "Code sent", description: "Check your email for the login code" });
        setMode("otp-verify");
      } else if (mode === "otp-verify") {
        const res = await fetch("/api/auth/otp/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ email, code: otpCode }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message);
        toast({ title: "Logged in" });
        await refetch();
      }
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    const clientId = (window as any).__GOOGLE_CLIENT_ID__;
    if (!clientId) {
      toast({ title: "Google sign-in not configured", variant: "destructive" });
      return;
    }
    const google = (window as any).google;
    if (!google?.accounts?.id) {
      toast({ title: "Google script not loaded", variant: "destructive" });
      return;
    }
    google.accounts.id.initialize({
      client_id: clientId,
      callback: async (response: any) => {
        setLoading(true);
        try {
          const res = await fetch("/api/auth/google", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ credential: response.credential }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.message);
          toast({ title: "Logged in with Google" });
          await refetch();
        } catch (err: any) {
          toast({ title: "Error", description: err.message, variant: "destructive" });
        } finally {
          setLoading(false);
        }
      },
    });
    google.accounts.id.prompt();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4" data-testid="auth-page">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-2">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center">
              <Network className="h-6 w-6 text-primary-foreground" />
            </div>
          </div>
          <CardTitle className="text-2xl" data-testid="text-auth-title">
            {mode === "signup" ? "Create your account" : mode === "otp-send" || mode === "otp-verify" ? "Sign in with code" : "Welcome back"}
          </CardTitle>
          <CardDescription>
            {mode === "signup" ? "Get started with Juice" : mode === "otp-send" ? "We'll send a code to your email" : mode === "otp-verify" ? "Enter the 6-digit code" : "Sign in to your workspace"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {(window as any).__GOOGLE_CLIENT_ID__ && (mode === "login" || mode === "signup") && (
            <>
              <Button variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={loading} data-testid="button-google-signin">
                <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                Continue with Google
              </Button>
              <div className="relative">
                <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
                <div className="relative flex justify-center text-xs uppercase"><span className="bg-card px-2 text-muted-foreground">or continue with email</span></div>
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <div className="space-y-2">
                <Label htmlFor="displayName">Name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input id="displayName" placeholder="Your name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="pl-10" data-testid="input-display-name" />
                </div>
              </div>
            )}

            {(mode === "login" || mode === "signup" || mode === "otp-send") && (
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input id="email" type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="pl-10" data-testid="input-email" />
                </div>
              </div>
            )}

            {(mode === "login" || mode === "signup") && (
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input id="password" type="password" placeholder="••••••" value={password} onChange={(e) => setPassword(e.target.value)} required className="pl-10" data-testid="input-password" />
                </div>
              </div>
            )}

            {mode === "signup" && (
              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input id="confirmPassword" type="password" placeholder="••••••" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required className="pl-10" data-testid="input-confirm-password" />
                </div>
              </div>
            )}

            {mode === "otp-verify" && (
              <div className="space-y-2">
                <Label htmlFor="otpCode">Verification Code</Label>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input id="otpCode" placeholder="123456" value={otpCode} onChange={(e) => setOtpCode(e.target.value)} required maxLength={6} className="pl-10 text-center tracking-widest text-lg" data-testid="input-otp-code" />
                </div>
                <p className="text-xs text-muted-foreground">Code sent to {email}</p>
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loading} data-testid="button-auth-submit">
              {loading ? "Please wait..." : mode === "signup" ? "Create Account" : mode === "otp-send" ? "Send Code" : mode === "otp-verify" ? "Verify & Sign In" : "Sign In"}
              {!loading && <ArrowRight className="ml-2 h-4 w-4" />}
            </Button>
          </form>

          <div className="space-y-2 text-center text-sm">
            {mode === "login" && (
              <>
                <button type="button" className="text-primary hover:underline block w-full" onClick={() => setMode("otp-send")} data-testid="link-otp-mode">
                  Sign in with email code instead
                </button>
                <p className="text-muted-foreground">
                  Don't have an account?{" "}
                  <button type="button" className="text-primary hover:underline" onClick={() => setMode("signup")} data-testid="link-signup">
                    Sign up
                  </button>
                </p>
              </>
            )}
            {mode === "signup" && (
              <p className="text-muted-foreground">
                Already have an account?{" "}
                <button type="button" className="text-primary hover:underline" onClick={() => setMode("login")} data-testid="link-login">
                  Sign in
                </button>
              </p>
            )}
            {(mode === "otp-send" || mode === "otp-verify") && (
              <button type="button" className="text-primary hover:underline" onClick={() => setMode("login")} data-testid="link-back-login">
                Back to password sign in
              </button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
