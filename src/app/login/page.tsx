
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth, useUser, useFirestore } from "@/firebase";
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
import { doc, getDoc, setDoc } from "firebase/firestore";

const SUPERADMIN_EMAIL = 'vinsystem@chemichal.net';

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"login" | "signup">("login");
  
  const auth = useAuth();
  const firestore = useFirestore();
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
        const userCredential = await initiateEmailSignIn(auth, email, password);
        
        // Verifica se il profilo utente esiste in Firestore, altrimenti crealo (specialmente per il superadmin)
        if (firestore && userCredential.user) {
          const userDocRef = doc(firestore, 'users', userCredential.user.uid);
          const userDoc = await getDoc(userDocRef);
          
          const isSuper = email.toLowerCase() === SUPERADMIN_EMAIL;
          
          if (!userDoc.exists() && isSuper) {
            const profile = {
              id: userCredential.user.uid,
              name: userCredential.user.displayName || "Superadmin Vinsystem",
              email: email.toLowerCase(),
              role: 'superadmin',
              canViewSchedule: true
            };
            await setDoc(userDocRef, profile);
          }
        }
      } else {
        const userCredential = await initiateEmailSignUp(auth, email, password);
        
        const isSuperadmin = email.toLowerCase() === SUPERADMIN_EMAIL;
        const role = isSuperadmin ? 'superadmin' : 'consulente';
        
        const newUserProfile = {
          id: userCredential.user.uid,
          name: name,
          email: email.toLowerCase(),
          role: role as any,
          managedConsultantIds: [],
          canViewSchedule: isSuperadmin
        };

        if (firestore) {
          await setDoc(doc(firestore, 'users', userCredential.user.uid), newUserProfile);
        }

        toast({ title: "Account creato", description: "Benvenuto nel sistema Vinsystem 2.0." });
      }
    } catch (err: any) {
      // NON usiamo console.error qui per evitare che NextJS mostri l'overlay di errore in dev mode
      let message = "Errore durante l'autenticazione.";
      
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        message = "Email o password errati. Se è il primo accesso per questa email, usa la scheda 'Registrati'.";
      } else if (err.code === 'auth/email-already-in-use') {
        message = "Indirizzo email già registrato. Prova ad accedere con la tua password.";
      } else if (err.code === 'auth/weak-password') {
        message = "La password deve contenere almeno 6 caratteri.";
      } else if (err.code === 'auth/network-request-failed') {
        message = "Errore di connessione. Controlla la tua rete.";
      }
      
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  if (isUserLoading) return <div className="min-h-screen flex items-center justify-center bg-slate-50"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>;

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 bg-[url('https://picsum.photos/seed/chemical-bg/1920/1080')] bg-cover bg-center">
      <div className="absolute inset-0 bg-primary/20 backdrop-blur-[2px]"></div>
      <Card className="w-full max-w-md relative shadow-2xl border-none rounded-3xl overflow-hidden">
        <CardHeader className="space-y-4 text-center pb-2 bg-white pt-10">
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
        <CardContent className="bg-white">
          <Tabs value={mode} onValueChange={(v) => { setMode(v as any); setError(null); }} className="w-full mb-6">
            <TabsList className="grid w-full grid-cols-2 bg-slate-100 p-1 rounded-xl">
              <TabsTrigger value="login" className="rounded-lg font-bold">Accedi</TabsTrigger>
              <TabsTrigger value="signup" className="rounded-lg font-bold">Registrati</TabsTrigger>
            </TabsList>
          </Tabs>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <Alert variant="destructive" className="rounded-xl border-none bg-red-50 text-red-800 animate-in fade-in slide-in-from-top-1">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="font-bold text-xs">{error}</AlertDescription>
              </Alert>
            )}
            {mode === "signup" && (
              <div className="space-y-2">
                <Label htmlFor="signup-name" className="text-[10px] uppercase font-black text-muted-foreground ml-1">Nome e Cognome</Label>
                <Input 
                  id="signup-name"
                  value={name} 
                  onChange={e=>setName(e.target.value)} 
                  required 
                  placeholder="es. Mario Rossi" 
                  className="bg-slate-50 rounded-xl h-11 border-none shadow-inner" 
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-[10px] uppercase font-black text-muted-foreground ml-1">Email Aziendale</Label>
              <Input 
                id="email"
                type="email" 
                value={email} 
                onChange={e=>setEmail(e.target.value)} 
                required 
                placeholder="es. nome.cognome@email.it" 
                className="bg-slate-50 rounded-xl h-11 border-none shadow-inner" 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-[10px] uppercase font-black text-muted-foreground ml-1">Password</Label>
              <Input 
                id="password"
                type="password" 
                value={password} 
                onChange={e=>setPassword(e.target.value)} 
                required 
                placeholder="••••••••" 
                className="bg-slate-50 rounded-xl h-11 border-none shadow-inner" 
              />
            </div>
            <Button type="submit" className="w-full h-12 font-black text-lg rounded-xl shadow-lg shadow-primary/20 mt-2" disabled={loading}>
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : mode === "login" ? "Entra nel Portale" : "Crea Account"}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col border-t bg-muted/10 p-6 rounded-b-3xl">
          <p className="text-[9px] text-center text-muted-foreground uppercase font-black tracking-widest">© {new Date().getFullYear()} Chemichal S.p.A. - Sistemi di Gestione</p>
        </CardFooter>
      </Card>
    </div>
  );
}
