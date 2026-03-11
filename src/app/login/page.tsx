
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth, useUser } from "@/firebase";
import { initiateEmailSignIn, initiateEmailSignUp } from "@/firebase/non-blocking-login";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { FlaskConical, Loader2, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useUsers } from "@/lib/contexts/UsersContext";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"login" | "signup">("login");
  
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const { addUser } = useUsers();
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
    if (mode === "signup" && !name) {
      setError("Inserisci il tuo nome e cognome.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (mode === "login") {
        await initiateEmailSignIn(auth, email, password);
      } else {
        const userCredential = await initiateEmailSignUp(auth, email, password);
        
        // Assegnazione ruolo: vinsystem@chemichal.net è SEMPRE superadmin
        const isSuperadmin = email.toLowerCase() === 'vinsystem@chemichal.net';
        const role = isSuperadmin ? 'superadmin' : 'consulente';
        
        addUser({
          id: userCredential.user.uid,
          name: name,
          email: email,
          role: role as any,
          managedConsultantIds: [],
          canViewSchedule: isSuperadmin
        });

        toast({ title: "Account creato", description: "Registrazione avvenuta con successo." });
      }
    } catch (err: any) {
      console.error("Auth Error:", err);
      let message = "Errore durante l'autenticazione.";
      if (err.code === 'auth/invalid-credential') message = "Credenziali non valide. Verifica email e password.";
      else if (err.code === 'auth/email-already-in-use') message = "Questa email è già registrata.";
      else if (err.code === 'auth/weak-password') message = "La password deve contenere almeno 6 caratteri.";
      else if (err.code === 'auth/user-not-found') message = "Utente non trovato.";
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  if (isUserLoading) return <div className="min-h-screen flex items-center justify-center bg-slate-50"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 bg-[url('https://picsum.photos/seed/chemical-bg/1920/1080')] bg-cover bg-center">
      <div className="absolute inset-0 bg-primary/20 backdrop-blur-[2px]"></div>
      <Card className="w-full max-w-md relative shadow-2xl border-none rounded-3xl">
        <CardHeader className="space-y-4 text-center pb-2">
          <div className="flex justify-center">
            <div className="bg-primary p-3 rounded-2xl shadow-lg">
              <FlaskConical className="h-10 w-10 text-primary-foreground" />
            </div>
          </div>
          <div className="space-y-1">
            <CardTitle className="text-3xl font-black tracking-tighter">Vinsystem 2.0 AI</CardTitle>
            <CardDescription className="font-bold text-muted-foreground uppercase tracking-widest text-[10px]">Chemichal SpA Solutions</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs value={mode} onValueChange={(v) => { setMode(v as any); setError(null); }} className="w-full mb-6">
            <TabsList className="grid w-full grid-cols-2 bg-slate-100">
              <TabsTrigger value="login" className="gap-2">Accedi</TabsTrigger>
              <TabsTrigger value="signup" className="gap-2">Registrati</TabsTrigger>
            </TabsList>
          </Tabs>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            {mode === "signup" && (
              <div className="space-y-2">
                <Label htmlFor="signup-name">Nome e Cognome</Label>
                <Input 
                  id="signup-name"
                  value={name} 
                  onChange={e=>setName(e.target.value)} 
                  required 
                  placeholder="Mario Rossi" 
                  className="bg-slate-50 rounded-xl h-11" 
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">Email Aziendale</Label>
              <Input 
                id="email"
                type="email" 
                value={email} 
                onChange={e=>setEmail(e.target.value)} 
                required 
                placeholder="es. info@chemichal.it" 
                className="bg-slate-50 rounded-xl h-11" 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input 
                id="password"
                type="password" 
                value={password} 
                onChange={e=>setPassword(e.target.value)} 
                required 
                placeholder="Almeno 6 caratteri" 
                className="bg-slate-50 rounded-xl h-11" 
              />
            </div>
            <Button type="submit" className="w-full h-12 font-black text-lg rounded-xl shadow-lg" disabled={loading}>
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : mode === "login" ? "Accedi" : "Registrati"}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col border-t bg-muted/10 p-6 rounded-b-3xl">
          <p className="text-[9px] text-center text-muted-foreground uppercase font-bold tracking-widest">© {new Date().getFullYear()} Chemichal S.p.A.</p>
        </CardFooter>
      </Card>
    </div>
  );
}
