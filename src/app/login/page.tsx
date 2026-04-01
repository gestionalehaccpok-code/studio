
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
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  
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
    if (!email || !password || loading) return;

    setLoading(true);
    setError(null);

    const cleanEmail = email.toLowerCase().trim();

    try {
      // 1. Tenta il login standard
      try {
        await initiateEmailSignIn(auth, cleanEmail, password);
      } catch (authErr: any) {
        // 2. Se l'utente non esiste su Firebase Auth
        if (authErr.code === 'auth/user-not-found' || authErr.code === 'auth/invalid-credential') {
          // Verifichiamo se l'utente è il Superadmin principale (Bootstrap)
          if (cleanEmail === SUPERADMIN_EMAIL) {
            try {
              await initiateEmailSignUp(auth, cleanEmail, password);
              toast({ title: "Superadmin Inizializzato", description: "Benvenuto nel sistema Vinsystem." });
            } catch (signUpErr: any) {
              if (signUpErr.code === 'auth/weak-password') {
                throw new Error("La password del Superadmin deve essere di almeno 6 caratteri.");
              }
              throw authErr;
            }
          } 
          // 3. Altrimenti verifichiamo se è un utente pre-caricato in Firestore dal Superadmin
          else {
            if (firestore) {
              const usersRef = collection(firestore, 'users');
              const q = query(usersRef, where('email', '==', cleanEmail));
              const querySnapshot = await getDocs(q);
              
              if (!querySnapshot.empty) {
                // Prendiamo il primo documento trovato (segnaposto)
                const userData = querySnapshot.docs[0].data();
                
                // Se la password corrisponde a quella assegnata dall'admin
                if (userData.password === password) {
                  // Eseguiamo l'auto-provisioning dell'account Auth
                  await initiateEmailSignUp(auth, cleanEmail, password);
                  toast({ title: "Account Attivato", description: "Il tuo profilo è stato configurato correttamente." });
                } else {
                  throw new Error("Password errata. Verifica le credenziali fornite dall'amministratore.");
                }
              } else {
                throw new Error("Utente non censito nel sistema. Contatta il Superadmin.");
              }
            }
          }
        } else {
          throw authErr;
        }
      }
      
      // 4. Verifica/Inizializzazione profilo utente su Firestore post-login
      if (firestore && auth.currentUser) {
        const newUid = auth.currentUser.uid;
        const userDocRef = doc(firestore, 'users', newUid);
        const userDoc = await getDoc(userDocRef);
        
        const isSuper = cleanEmail === SUPERADMIN_EMAIL;
        
        // Cerchiamo TUTTI i documenti associati a questa email per gestire duplicati e segnaposto
        const usersRef = collection(firestore, 'users');
        const qEmail = query(usersRef, where('email', '==', cleanEmail));
        const emailSnapshot = await getDocs(qEmail);
        
        // Se il documento con l'UID di Auth non esiste, o se abbiamo trovato altri documenti con la stessa email
        if (!userDoc.exists() || emailSnapshot.size > 1) {
          let baseProfileData: any = {};
          const oldIdsToMigrate: string[] = [];

          // Analizziamo tutti i documenti trovati per recuperare i dati e segnare quelli da eliminare
          emailSnapshot.docs.forEach(d => {
            if (d.id !== newUid) {
              // Questo è un duplicato o un segnaposto (USR-...)
              baseProfileData = { ...baseProfileData, ...d.data() };
              oldIdsToMigrate.push(d.id);
            }
          });

          // Se è il superadmin e non avevamo dati, inizializziamo il profilo base
          if (isSuper && Object.keys(baseProfileData).length === 0) {
            baseProfileData = {
              name: "Superadmin Vinsystem",
              role: 'superadmin',
              canViewSchedule: true,
              managedConsultantIds: []
            };
          }

          // Creiamo/Aggiorniamo il documento definitivo con l'ID corretto (Auth UID)
          const finalProfile = {
            ...baseProfileData,
            id: newUid,
            email: cleanEmail,
            emailVerified: true
          };
          
          // Rimuoviamo il campo password dal documento Firestore per sicurezza dopo il primo login
          if (finalProfile.password) delete finalProfile.password;

          await setDoc(userDocRef, finalProfile, { merge: true });

          // MIGRAZIONE RIFERIMENTI IN TUTTO IL DATABASE per ogni vecchio ID trovato
          for (const oldId of oldIdsToMigrate) {
            // A. Aggiorna assegnazioni Clienti
            const clientsRef = collection(firestore, 'clients');
            const qClients = query(clientsRef, where('assignedUserIds', 'array-contains', oldId));
            const clientsSnap = await getDocs(qClients);
            for (const cDoc of clientsSnap.docs) {
              const updatedIds = (cDoc.data().assignedUserIds || []).map((id: string) => id === oldId ? newUid : id);
              await updateDoc(doc(firestore, 'clients', cDoc.id), { assignedUserIds: updatedIds });
            }

            // B. Aggiorna riferimenti in Contratti
            const contractsRef = collection(firestore, 'contracts');
            // Aggiorna creato da
            const qCreated = query(contractsRef, where('createdBy', '==', oldId));
            const createdSnap = await getDocs(qCreated);
            for (const jDoc of createdSnap.docs) {
              await updateDoc(doc(firestore, 'contracts', jDoc.id), { createdBy: newUid });
            }
            // Aggiorna assegnati ufficio
            const qAssigned = query(contractsRef, where('globalAssignedToIds', 'array-contains', oldId));
            const assignedSnap = await getDocs(qAssigned);
            for (const jDoc of assignedSnap.docs) {
              const updatedAss = (jDoc.data().globalAssignedToIds || []).map((id: string) => id === oldId ? newUid : id);
              await updateDoc(doc(firestore, 'contracts', jDoc.id), { globalAssignedToIds: updatedAss });
            }

            // C. Aggiorna Verbali (ispettore)
            const reportsRef = collection(firestore, 'reports');
            const qReports = query(reportsRef, where('inspectorId', '==', oldId));
            const reportsSnap = await getDocs(qReports);
            for (const rDoc of reportsSnap.docs) {
              await updateDoc(doc(firestore, 'reports', rDoc.id), { inspectorId: newUid });
            }

            // D. Aggiorna Notifiche
            const notifRef = collection(firestore, 'notifications');
            const qNotifA = query(notifRef, where('metadata.authorId', '==', oldId));
            const notifASnap = await getDocs(qNotifA);
            for (const nDoc of notifASnap.docs) {
              await updateDoc(doc(firestore, 'notifications', nDoc.id), { 'metadata.authorId': newUid });
            }
            const qNotifC = query(notifRef, where('metadata.consultantId', '==', oldId));
            const notifCSnap = await getDocs(qNotifC);
            for (const nDoc of notifCSnap.docs) {
              await updateDoc(doc(firestore, 'notifications', nDoc.id), { 'metadata.consultantId': newUid });
            }

            // ELIMINIAMO il vecchio documento segnaposto/duplicato
            await deleteDoc(doc(firestore, 'users', oldId));
          }
        }
      }
    } catch (err: any) {
      let message = "Errore durante l'autenticazione.";
      if (err.message) {
        message = err.message;
      } else if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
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
              <div className="relative">
                <Input 
                  id="password"
                  type={showPassword ? "text" : "password"} 
                  value={password} 
                  onChange={e=>setPassword(e.target.value)} 
                  required 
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
