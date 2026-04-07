
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { 
  Library, 
  Upload, 
  FileText, 
  Search, 
  Trash2, 
  Clock, 
  User, 
  Info, 
  FileDown, 
  Check,
  Eye,
  Loader2,
  FileSpreadsheet,
  Image as ImageIcon,
  File as FileIcon
} from "lucide-react";
import { useState, useMemo, useRef } from "react";
import { useUtility } from "@/lib/contexts/UtilityContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser, useStorage } from "@/firebase";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { uploadFileToStorage, deleteFileFromStorage } from "@/lib/storage-utils";

export default function UtilityPage() {
  const { files, addFile, deleteFile } = useUtility();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [isUploadOpen, setIsNewUploadOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const isSuperadmin = currentUserProfile?.role === 'superadmin';

  const filteredFiles = useMemo(() => {
    return files.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [files, searchQuery]);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedExtensions = ['pdf', 'xlsx', 'xls', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'gif'];
      const extension = file.name.split('.').pop()?.toLowerCase();
      
      if (!extension || !allowedExtensions.includes(extension)) {
        toast({
          title: "Formato non supportato",
          description: "Puoi caricare file PDF, Excel, Word o Immagini.",
          variant: "destructive"
        });
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !currentUserProfile) return;

    setIsUploading(true);
    try {
      const fileName = `${Date.now()}_${selectedFile.name}`;
      const storagePath = `utility/${fileName}`;
      
      const downloadURL = await uploadFileToStorage(storage, selectedFile, storagePath);

      const newUtilityFile = {
        id: `UTIL-${Date.now()}`,
        name: selectedFile.name,
        size: (selectedFile.size / 1024).toFixed(1) + " KB",
        url: downloadURL,
        uploadedAt: format(new Date(), 'dd-MM-yyyy HH:mm'),
        uploadedBy: currentUserProfile.name
      };

      addFile(newUtilityFile);
      toast({
        title: "File Salvato su Storage",
        description: `Il documento ${selectedFile.name} è ora disponibile per tutto il team.`,
      });

      setIsNewUploadOpen(false);
      setSelectedFile(null);
    } catch (error) {
      toast({
        title: "Errore Caricamento",
        description: "Impossibile caricare il file su Firebase Storage.",
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (file: any) => {
    try {
      if (file.url.includes('firebasestorage')) {
        await deleteFileFromStorage(storage, file.url);
      }
      deleteFile(file.id);
      toast({ title: "File Eliminato" });
    } catch (error) {
      toast({ title: "Errore", description: "Impossibile eliminare il file dallo storage.", variant: "destructive" });
    }
  };

  const handleView = (url: string) => {
    if (!url) return;
    window.open(url, '_blank');
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'pdf': return <FileText className="h-5 w-5 text-red-600" />;
      case 'xlsx':
      case 'xls': return <FileSpreadsheet className="h-5 w-5 text-green-600" />;
      case 'doc':
      case 'docx': return <FileIcon className="h-5 w-5 text-blue-600" />;
      case 'jpg':
      case 'jpeg':
      case 'png':
      case 'gif': return <ImageIcon className="h-5 w-5 text-purple-600" />;
      default: return <FileIcon className="h-5 w-5 text-slate-600" />;
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black tracking-tighter mb-2">Area Utility</h1>
            <p className="text-muted-foreground font-medium">Repository centrale di documentazione, template e manuali aziendali.</p>
          </div>
          {isSuperadmin && (
            <Button className="gap-2 rounded-xl shadow-lg shadow-primary/20 px-6" onClick={() => setIsNewUploadOpen(true)}>
              <Upload className="h-4 w-4" /> Carica Documento
            </Button>
          )}
        </div>

        <Card className="shadow-sm border-none bg-white">
          <CardHeader className="pb-4 border-b">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <Library className="h-5 w-5 text-primary" /> Documentazione Disponibile
              </CardTitle>
              <div className="relative w-full md:w-[350px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Cerca documento per nome..." 
                  className="pl-9 h-10 border-none bg-slate-50 shadow-inner rounded-xl"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50">
                  <TableHead className="font-black uppercase text-[10px] pl-6">Documento</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Data Caricamento</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Caricato Da</TableHead>
                  <TableHead className="font-black uppercase text-[10px]">Dimensione</TableHead>
                  <TableHead className="text-right font-black uppercase text-[10px] pr-6">Azioni</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredFiles.map((file) => (
                  <TableRow key={file.id} className="hover:bg-slate-50/50 transition-colors group">
                    <TableCell className="pl-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-slate-100 rounded-lg">
                          {getFileIcon(file.name)}
                        </div>
                        <span className="font-bold text-sm text-slate-700">{file.name}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                        <Clock className="h-3.5 w-3.5" />
                        {file.uploadedAt}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
                        <User className="h-3.5 w-3.5 opacity-50" />
                        {file.uploadedBy}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="text-[10px] font-black uppercase bg-slate-100 text-slate-500 border-none">
                        {file.size}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="flex justify-end gap-2">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-9 w-9 text-slate-500 hover:bg-slate-100 rounded-xl"
                          onClick={() => handleView(file.url)}
                          title="Visualizza"
                        >
                          <Eye className="h-5 w-5" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-9 w-9 text-primary hover:bg-primary/10 rounded-xl"
                          onClick={() => handleView(file.url)}
                          title="Scarica"
                        >
                          <FileDown className="h-5 w-5" />
                        </Button>
                        {isSuperadmin && (
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-9 w-9 text-destructive hover:bg-red-50 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity"
                                title="Elimina Documento"
                              >
                                <Trash2 className="h-4.5 w-4.5" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="rounded-[2.5rem] border-none shadow-2xl">
                              <AlertDialogHeader>
                                <div className="p-4 bg-red-100 text-red-600 rounded-2xl w-fit mb-4">
                                  <Trash2 className="h-8 w-8" />
                                </div>
                                <AlertDialogTitle className="font-black text-xl">Elimina Documento</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Sei sicuro di voler rimuovere il file <strong>{file.name}</strong>? Non sarà più disponibile per il download.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter className="bg-slate-50 p-4 -m-6 mt-4 rounded-b-[2.5rem] border-t flex gap-2">
                                <AlertDialogCancel className="rounded-xl font-bold">Annulla</AlertDialogCancel>
                                <AlertDialogAction 
                                  className="bg-red-600 hover:bg-red-700 text-white rounded-xl font-black px-6"
                                  onClick={() => handleDelete(file)}
                                >
                                  Conferma Eliminazione
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredFiles.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="h-64 text-center">
                      <div className="flex flex-col items-center justify-center gap-3 text-muted-foreground italic">
                        <div className="bg-slate-50 p-6 rounded-full mb-2">
                          <Library className="h-12 w-12 opacity-10" />
                        </div>
                        <p className="text-sm font-bold text-slate-400">Nessun documento presente nella sezione utility.</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Modal Upload File */}
        <Dialog open={isUploadOpen} onOpenChange={setIsNewUploadOpen}>
          <DialogContent className="sm:max-w-[500px] rounded-[2.5rem] overflow-hidden p-0 border-none shadow-2xl">
            <DialogHeader className="p-8 border-b bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary text-white rounded-2xl shadow-lg">
                  <Upload className="h-8 w-8" />
                </div>
                <div>
                  <DialogTitle className="text-2xl font-black tracking-tight">Carica Documento</DialogTitle>
                  <DialogDescription className="font-bold text-[10px] uppercase text-primary mt-1">Archiviazione Repository Utility</DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="p-8 space-y-6">
              <div 
                className="border-2 border-dashed rounded-[2rem] p-10 flex flex-col items-center justify-center bg-slate-50/50 hover:bg-slate-50 transition-colors cursor-pointer group"
                onClick={() => !isUploading && fileInputRef.current?.click()}
              >
                {isUploading ? (
                  <Loader2 className="h-12 w-12 text-primary animate-spin mb-4" />
                ) : (
                  <Library className="h-12 w-12 text-muted-foreground mb-4 group-hover:text-primary transition-colors opacity-30" />
                )}
                {selectedFile ? (
                  <div className="text-center space-y-2">
                    <p className="text-sm font-black text-primary flex items-center justify-center gap-2">
                      <Check className="h-4 w-4" /> {selectedFile.name}
                    </p>
                    <p className="text-[10px] text-muted-foreground font-bold uppercase">{(selectedFile.size / 1024).toFixed(1)} KB</p>
                    {!isUploading && (
                      <Button variant="ghost" size="sm" className="text-red-600 font-bold h-7" onClick={(e) => { e.stopPropagation(); setSelectedFile(null); }}>Cambia file</Button>
                    )}
                  </div>
                ) : (
                  <div className="text-center">
                    <p className="text-sm font-black text-slate-600">Sfoglia o trascina qui il file</p>
                    <p className="text-[10px] text-muted-foreground uppercase font-black mt-1">PDF, Excel, Word, Immagini (Max 15MB)</p>
                  </div>
                )}
                <input 
                  type="file" 
                  className="hidden" 
                  ref={fileInputRef} 
                  accept=".pdf,.xlsx,.xls,.doc,.docx,image/*" 
                  onChange={handleFileSelect} 
                  disabled={isUploading} 
                />
              </div>

              <Alert className="bg-blue-50 border-blue-100 rounded-xl">
                <Info className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-[11px] text-blue-800 leading-tight">
                  I file caricati saranno archiviati in modo sicuro e accessibili a tutto il team autorizzato.
                </AlertDescription>
              </Alert>
            </div>

            <DialogFooter className="p-8 border-t bg-slate-50/50 flex flex-row items-center justify-between">
              <Button variant="ghost" onClick={() => setIsNewUploadOpen(false)} className="font-bold rounded-xl h-12 px-6" disabled={isUploading}>Annulla</Button>
              <Button 
                onClick={handleUpload} 
                disabled={!selectedFile || isUploading}
                className="bg-primary hover:bg-primary/90 text-white font-black px-10 rounded-xl h-14 shadow-lg shadow-primary/20 gap-2"
              >
                {isUploading ? "Caricamento..." : "Carica Ora"} {!isUploading && <Check className="h-4 w-4" />}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
