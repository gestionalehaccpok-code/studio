"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth, useUser } from "@/firebase";
import { initiateEmailSignIn, initiateEmailSignUp } from "@/firebase/non-blocking-login";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { FlaskConical, Loader2, AlertCircle, UserPlus, LogIn } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"login" | "signup">("login");
  
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (!isUserLoading && user) {
      router.push("/dashboard");
    }
  }, [user, isUserLoading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    setLoading(true);
    setError(null);

    try {
      if (mode === "login") {
        await initiateEmailSignIn(auth, email, password);
      } else {
        await initiateEmailSignUp(auth, email, password);
        toast({
          title: "Account creato",
          description: "Registrazione avvenuta con successo. Verrai reindirizzato...",
        });
      }
    } catch (err: any) {
      // Rimuoviamo console.error per evitare che Next.js mostri l'overlay di errore 
      // in fase di sviluppo per errori di autenticazione previsti (es. credenziali errate).
      
      let message = "Si è verificato un errore durante l'autenticazione.";
      
      // Mapping dei codici di errore comuni di Firebase Auth
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/invalid-login-credentials') {
        message = "Credenziali non valide. Controlla email e password.";
      } else if (err.code === 'auth/user-not-found') {
        message = "Utente non trovato.";
      } else if (err.code === 'auth/wrong-password') {
        message = "Password errata.";
      } else if (err.code === 'auth/email-already-in-use') {
        message = "Questa email è già associata a un account.";
      } else if (err.code === 'auth/weak-password') {
        message = "La password deve contenere almeno 6 caratteri.";
      } else if (err.code === 'auth/invalid-email') {
        message = "L'indirizzo email inserito non è valido.";
      } else if (err.code === 'auth/too-many-requests') {
        message = "Troppi tentativi falliti. Riprova più tardi.";
      }
      
      setError(message);
      setLoading(false);
    }
  };

  if (isUserLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 bg-[url('https://picsum.photos/seed/chemical-bg/1920/1080')] bg-cover bg-center">
      <div className="absolute inset-0 bg-primary/20 backdrop-blur-[2px]"></div>
      <Card className="w-full max-w-md relative shadow-2xl border-none">
        <CardHeader className="space-y-4 text-center pb-2">
          <div className="flex justify-center">
            <div className="bg-primary p-3 rounded-2xl shadow-lg">
              <FlaskConical className="h-10 w-10 text-primary-foreground" />
            </div>
          </div>
          <div className="space-y-1">
            <CardTitle className="text-3xl font-black tracking-tighter">Vinsystem 2.0 AI</CardTitle>
            <CardDescription className="font-bold text-muted-foreground uppercase tracking-widest text-[10px]">
              Chemichal SpA Solutions
            </CardDescription>
          </div>
        </CardHeader>
        
        <CardContent>
          <Tabs value={mode} onValueChange={(v) => setMode(v as any)} className="w-full mb-6">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login" className="gap-2">
                <LogIn className="h-4 w-4" /> Accedi
              </TabsTrigger>
              <TabsTrigger value="signup" className="gap-2">
                <UserPlus className="h-4 w-4" /> Registrati
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Attenzione</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email Aziendale</Label>
              <Input 
                id="email" 
                type="email" 
                placeholder="nome.cognome@chemical.net" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required 
                className="bg-muted/30"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                {mode === "login" && (
                  <Button variant="link" className="px-0 font-normal text-xs text-muted-foreground" type="button">
                    Password dimenticata?
                  </Button>
                )}
              </div>
              <Input 
                id="password" 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required 
                className="bg-muted/30"
                placeholder="Almeno 6 caratteri"
              />
            </div>
            <Button type="submit" className="w-full h-11 font-bold text-base" disabled={loading}>
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : mode === "login" ? (
                "Accedi al Portale"
              ) : (
                "Crea Account"
              )}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col border-t bg-muted/10 p-6">
          <p className="text-[10px] text-center text-muted-foreground">
            © {new Date().getFullYear()} Chemichal S.p.A. - Tutti i diritti riservati.<br />
            L'accesso è riservato esclusivamente al personale autorizzato.
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}
