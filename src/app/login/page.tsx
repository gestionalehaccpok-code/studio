
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth, useUser, useFirestore } from "@/firebase";
import { initiateEmailSignIn, initiateEmailSignUp } from "@/firebase/non-blocking-login";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { FlaskConical, Loader2, AlertCircle, LockKeyhole, Eye, EyeOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { doc, getDoc, setDoc, collection, query, where, getDocs, deleteDoc, updateDoc, writeBatch } from "firebase/firestore";

const SUPERADMIN_EMAIL = 'vinsystem@chemichal.net';

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [provisioning, setProvisioning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  
  const auth = useAuth();
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    // Reindirizza solo se non stiamo eseguendo il provisioning del profilo
    if (!isUserLoading && user && !provisioning) {
      router.push("/dashboard");
    }
  }, [user, isUserLoading, provisioning, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || loading) return;

    setLoading(true);
    setError(null);

    const cleanEmail = email.toLowerCase().trim();

    try {
      // 1. Tenta il login standard
      try {
        await initiateEmailSignIn(auth, cleanEmail, password);
      } catch (authErr: any) {
        // 2. Se l'utente non viene autenticato (credenziali errate o non esistenti)
        if (authErr.code === 'auth/user-not-found' || authErr.code === 'auth/invalid-credential') {
          if (cleanEmail === SUPERADMIN_EMAIL) {
            try {
              await initiateEmailSignUp(auth, cleanEmail, password);
              toast({ title: "Superadmin Inizializzato" });
            } catch (signUpErr: any) {
              if (signUpErr.code === 'auth/email-already-in-use') {
                throw new Error("Password errata per l'account Superadmin.");
              }
              throw signUpErr;
            }
          } else {
            // Verifica se esiste un segnaposto creato dall'admin
            if (firestore) {
              const placeholderId = `pre_${cleanEmail.replace(/[.@]/g, '_')}`;
              const placeholderRef = doc(firestore, 'users', placeholderId);
              let placeholderDoc = await getDoc(placeholderRef);
              
              let userData = placeholderDoc.exists() ? placeholderDoc.data() : null;

              if (!userData) {
                const q = query(collection(firestore, 'users'), where('email', '==', cleanEmail));
                const qSnap = await getDocs(q);
                if (!qSnap.empty) userData = qSnap.docs[0].data();
              }

              if (userData && userData.password === password) {
                setProvisioning(true);
                try {
                  await initiateEmailSignUp(auth, cleanEmail, password);
                  toast({ title: "Account Attivato" });
                } catch (signUpErr: any) {
                  if (signUpErr.code === 'auth/email-already-in-use') {
                    setProvisioning(false);
                    throw new Error("Password errata. L'account è già stato attivato.");
                  }
                  throw signUpErr;
                }
              } else {
                throw new Error("Credenziali non valide o utente non censito.");
              }
            }
          }
        } else {
          throw authErr;
        }
      }
      
      // 3. Migrazione Profilo e Riferimenti
      if (firestore && auth.currentUser) {
        const newUid = auth.currentUser.uid;
        const userDocRef = doc(firestore, 'users', newUid);
        const userDoc = await getDoc(userDocRef);
        
        const qEmail = query(collection(firestore, 'users'), where('email', '==', cleanEmail));
        const emailSnapshot = await getDocs(qEmail);
        
        const oldDocs = emailSnapshot.docs.filter(d => d.id !== newUid);

        if (!userDoc.exists() || oldDocs.length > 0) {
          setProvisioning(true);
          const batch = writeBatch(firestore);
          
          let mergedData: any = {
            id: newUid,
            email: cleanEmail,
            emailVerified: true,
            role: 'consulente',
            canViewSchedule: false
          };

          // Bootstrap Superadmin
          if (cleanEmail === SUPERADMIN_EMAIL) {
            mergedData.name = "Superadmin Vinsystem";
            mergedData.role = 'superadmin';
            mergedData.canViewSchedule = true;
          }

          // Merge dati dai vecchi documenti
          const oldIds: string[] = [];
          oldDocs.forEach(d => {
            const data = d.data();
            mergedData = { ...mergedData, ...data, id: newUid };
            oldIds.push(d.id);
            batch.delete(d.ref);
          });

          if (mergedData.password) delete mergedData.password;
          
          batch.set(userDocRef, mergedData, { merge: true });
          await batch.commit();

          // Migrazione riferimenti in background
          for (const oldId of oldIds) {
            const qClients = query(collection(firestore, 'clients'), where('assignedUserIds', 'array-contains', oldId));
            const clientsSnap = await getDocs(qClients);
            for (const cDoc of clientsSnap.docs) {
              const updated = (cDoc.data().assignedUserIds || []).map((id: string) => id === oldId ? newUid : id);
              await updateDoc(cDoc.ref, { assignedUserIds: updated });
            }

            const qCreated = query(collection(firestore, 'contracts'), where('createdBy', '==', oldId));
            const createdSnap = await getDocs(qCreated);
            for (const jDoc of createdSnap.docs) await updateDoc(jDoc.ref, { createdBy: newUid });

            const qAssigned = query(collection(firestore, 'contracts'), where('globalAssignedToIds', 'array-contains', oldId));
            const assignedSnap = await getDocs(qAssigned);
            for (const jDoc of assignedSnap.docs) {
              const updated = (jDoc.data().globalAssignedToIds || []).map((id: string) => id === oldId ? newUid : id);
              await updateDoc(jDoc.ref, { globalAssignedToIds: updated });
            }

            const qReports = query(collection(firestore, 'reports'), where('inspectorId', '==', oldId));
            const reportsSnap = await getDocs(qReports);
            for (const rDoc of reportsSnap.docs) await updateDoc(rDoc.ref, { inspectorId: newUid });
          }
          
          setProvisioning(false);
        }
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Errore di autenticazione. Verifica le credenziali.");
      setProvisioning(false);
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
            <CardTitle className="text-3xl font-black tracking-tighter text-slate-900">Vinsystem 2.0 AI</CardTitle>
            <CardDescription className="font-bold text-muted-foreground uppercase tracking-widest text-[10px]">Gestione Riservata Chemichal SpA</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="bg-white pt-6">
          <div className="mb-8 flex items-center gap-3 p-3 bg-slate-50 border rounded-2xl">
            <div className="p-2 bg-white rounded-xl shadow-sm text-primary">
              <LockKeyhole className="h-4 w-4" />
            </div>
            <p className="text-[11px] font-bold text-slate-600 leading-tight">
              Accesso limitato al personale autorizzato. Solo il Superadmin può abilitare nuovi profili.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <Alert variant="destructive" className="rounded-xl border-none bg-red-50 text-red-800">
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
                disabled={loading || provisioning}
                placeholder="es. nome@chemichal.net" 
                className="bg-slate-50 rounded-xl h-12 border-none shadow-inner text-sm font-medium" 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password" className="text-[10px] uppercase font-black text-muted-foreground ml-1">Password</Label>
              <div className="relative">
                <Input 
                  id="password"
                  type={showPassword ? "text" : "password"} 
                  value={password} 
                  onChange={e=>setPassword(e.target.value)} 
                  required 
                  disabled={loading || provisioning}
                  placeholder="••••••••" 
                  className="bg-slate-50 rounded-xl h-12 border-none shadow-inner text-sm font-medium pr-12" 
                />
                <button 
                  type="button" 
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-primary transition-colors"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>
            <Button type="submit" className="w-full h-12 font-black text-lg rounded-xl shadow-lg shadow-primary/20 mt-4" disabled={loading || provisioning}>
              {(loading || provisioning) ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Accedi al Portale"}
            </Button>
            {provisioning && (
              <p className="text-[10px] text-center font-black text-primary uppercase animate-pulse mt-2">Configurazione profilo in corso...</p>
            )}
          </form>
        </CardContent>
        <CardFooter className="flex flex-col border-t bg-muted/10 p-6 rounded-b-3xl">
          <p className="text-[9px] text-center text-muted-foreground uppercase font-black tracking-widest">© {new Date().getFullYear()} Chemichal S.p.A. - Divisione Sistemi AI</p>
        </CardFooter>
      </Card>
    </div>
  );
}
