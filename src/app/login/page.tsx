
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth, useUser, useFirestore } from "@/firebase";
import { initiateEmailSignIn, initiateEmailSignUp } from "@/firebase/non-blocking-login";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { FlaskConical, Loader2, AlertCircle, LockKeyhole } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { doc, getDoc, setDoc, collection, query, where, getDocs } from "firebase/firestore";

const SUPERADMIN_EMAIL = 'vinsystem@chemichal.net';

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const auth = useAuth();
  const firestore = useFirestore();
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
      // Tenta il login standard
      try {
        await initiateEmailSignIn(auth, email, password);
      } catch (authErr: any) {
        // Se il login fallisce perché l'utente non esiste su Firebase Auth,
        // verifichiamo se è stato pre-autorizzato dal Superadmin su Firestore
        if (authErr.code === 'auth/invalid-credential' || authErr.code === 'auth/user-not-found') {
          if (firestore) {
            const usersRef = collection(firestore, 'users');
            const q = query(usersRef, where('email', '==', email.toLowerCase()));
            const querySnapshot = await getDocs(q);
            
            if (!querySnapshot.empty) {
              const userData = querySnapshot.docs[0].data();
              
              // Se la password corrisponde a quella assegnata dall'admin
              if (userData.password === password) {
                // Eseguiamo l'auto-provisioning dell'account Auth
                await initiateEmailSignUp(auth, email, password);
                toast({ title: "Account Attivato", description: "Il tuo account è stato configurato per il primo accesso." });
                return;
              }
            }
          }
        }
        // Se arriviamo qui, è un errore di credenziali reale
        throw authErr;
      }
      
      // Verifica/Inizializzazione profilo Superadmin post-login
      if (firestore && auth.currentUser) {
        const userDocRef = doc(firestore, 'users', auth.currentUser.uid);
        const userDoc = await getDoc(userDocRef);
        
        const isSuper = email.toLowerCase() === SUPERADMIN_EMAIL;
        
        if (!userDoc.exists() && isSuper) {
          const profile = {
            id: auth.currentUser.uid,
            name: "Superadmin Vinsystem",
            email: email.toLowerCase(),
            role: 'superadmin',
            canViewSchedule: true,
            managedConsultantIds: []
          };
          await setDoc(userDocRef, profile);
          toast({ title: "Profilo Superadmin", description: "Sistema inizializzato correttamente." });
        } else if (!userDoc.exists()) {
          setError("Profilo non configurato. Contatta l'amministratore.");
          return;
        }
      }
    } catch (err: any) {
      let message = "Errore durante l'autenticazione.";
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        message = "Email o password errati. Verifica i dati inseriti.";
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
      <div className="absolute inset-0 bg-primary/25 backdrop-blur-[3px]"></div>
      <Card className="w-full max-w-md relative shadow-2xl border-none rounded-3xl overflow-hidden animate-in fade-in zoom-in-95 duration-500">
        <CardHeader className="space-y-4 text-center pb-2 bg-white pt-10">
          <div className="flex justify-center">
            <div className="bg-primary p-3 rounded-2xl shadow-lg">
              <FlaskConical className="h-10 w-10 text-primary-foreground" />
            </div>
          </div>
          <div className="space-y-1">
            <CardTitle className="text-3xl font-black tracking-tighter">Vinsystem 2.0 AI</CardTitle>
            <CardDescription className="font-bold text-muted-foreground uppercase tracking-widest text-[10px]">Gestione Riservata Chemichal SpA</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="bg-white pt-6">
          <div className="mb-8 flex items-center gap-3 p-3 bg-slate-50 border rounded-2xl">
            <div className="p-2 bg-white rounded-xl shadow-sm text-primary">
              <LockKeyhole className="h-4 w-4" />
            </div>
            <p className="text-[11px] font-bold text-slate-600 leading-tight">
              Accesso limitato al personale autorizzato. Gli account sono gestiti centralmente dal Superadmin.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <Alert variant="destructive" className="rounded-xl border-none bg-red-50 text-red-800 animate-in slide-in-from-top-1">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="font-bold text-xs">{error}</AlertDescription>
              </Alert>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="email" className="text-[10px] uppercase font-black text-muted-foreground ml-1">Email Aziendale</Label>
              <Input 
                id="email"
                type="email" 
                value={email} 
                onChange={e=>setEmail(e.target.value)} 
                required 
                placeholder="es. nome@chemichal.net" 
                className="bg-slate-50 rounded-xl h-12 border-none shadow-inner text-sm font-medium" 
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
                className="bg-slate-50 rounded-xl h-12 border-none shadow-inner text-sm font-medium" 
              />
            </div>
            <Button type="submit" className="w-full h-12 font-black text-lg rounded-xl shadow-lg shadow-primary/20 mt-4 transition-all hover:scale-[1.02]" disabled={loading}>
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Accedi al Portale"}
            </Button>
          </form>
        </CardContent>
        <CardFooter className="flex flex-col border-t bg-muted/10 p-6 rounded-b-3xl">
          <p className="text-[9px] text-center text-muted-foreground uppercase font-black tracking-widest">© {new Date().getFullYear()} Chemichal S.p.A. - Divisione Sistemi AI</p>
        </CardFooter>
      </Card>
    </div>
  );
}
