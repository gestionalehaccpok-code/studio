
"use client";

import DashboardLayout from "@/components/layout/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { 
  Send, 
  Users, 
  User as UserIcon, 
  Building2, 
  AlertTriangle, 
  Search,
  MessageSquare,
  ShieldAlert,
  Clock,
  Briefcase,
  Paperclip,
  FileText,
  X,
  Loader2,
  FileDown,
  Image as ImageIcon,
  Check,
  CheckCheck,
  Dot
} from "lucide-react";
import { useState, useMemo, useEffect, useRef } from "react";
import { useChat } from "@/lib/contexts/ChatContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser, useStorage } from "@/firebase";
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";
import { ChatMessage, User } from "@/lib/types";
import { uploadFileToStorage } from "@/lib/storage-utils";
import { useToast } from "@/hooks/use-toast";

export default function ChatPage() {
  const { messages, sendMessage, markAsRead, getUnreadCountForThread } = useChat();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  const storage = useStorage();
  const { toast } = useToast();
  
  const [selectedReceiverId, setSelectedReceiverId] = useState<string>('office-group');
  const [messageText, setMessageText] = useState("");
  const [searchUser, setSearchUser] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  // Ordinamento: prima chi ha messaggi non letti, poi per nome
  const filteredUsers = useMemo(() => {
    return users
      .filter(u => 
        u.id !== authUser?.uid && 
        u.name.toLowerCase().includes(searchUser.toLowerCase())
      )
      .sort((a, b) => {
        const unreadA = getUnreadCountForThread(a.id);
        const unreadB = getUnreadCountForThread(b.id);
        
        if (unreadA !== unreadB) return unreadB - unreadA; // Chi ha messaggi non letti va sopra
        return a.name.localeCompare(b.name);
      });
  }, [users, authUser, searchUser, getUnreadCountForThread]);

  const currentThreadMessages = useMemo(() => {
    if (!selectedReceiverId || !authUser) return [];
    
    if (selectedReceiverId === 'office-group') {
      return messages.filter(m => m.receiverId === 'office-group');
    }
    
    return messages.filter(m => 
      (m.senderId === authUser.uid && m.receiverId === selectedReceiverId) ||
      (m.senderId === selectedReceiverId && m.receiverId === authUser.uid)
    );
  }, [messages, selectedReceiverId, authUser]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
    
    // Mark as read when viewing thread
    const unreadInThread = currentThreadMessages.filter(m => !m.isRead && (m.receiverId === authUser?.uid || (selectedReceiverId === 'office-group' && m.receiverId === 'office-group' && m.senderId !== authUser?.uid)));
    unreadInThread.forEach(m => markAsRead(m.id));
  }, [currentThreadMessages, authUser, selectedReceiverId, markAsRead]);

  const handleSend = async () => {
    if (!messageText.trim() && !selectedFile) return;

    let attachmentData = undefined;

    if (selectedFile) {
      setIsUploading(true);
      try {
        const path = `chats/${selectedReceiverId}/${Date.now()}_${selectedFile.name}`;
        const url = await uploadFileToStorage(storage, selectedFile, path);
        attachmentData = {
          name: selectedFile.name,
          url: url,
          type: selectedFile.type,
          size: (selectedFile.size / 1024).toFixed(1) + " KB"
        };
      } catch (err) {
        toast({ title: "Errore Caricamento", description: "Impossibile caricare l'allegato.", variant: "destructive" });
        setIsUploading(false);
        return;
      }
    }

    sendMessage(selectedReceiverId, messageText, 'direct', null, attachmentData);
    setMessageText("");
    setSelectedFile(null);
    setIsUploading(false);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({ title: "File troppo grande", description: "Il limite è 10MB.", variant: "destructive" });
        return;
      }
      setSelectedFile(file);
    }
  };

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  return (
    <DashboardLayout>
      <div className="h-[calc(100vh-180px)] flex gap-6 overflow-hidden">
        {/* Sidebar Utenti */}
        <Card className="w-80 flex flex-col border-none shadow-xl bg-white rounded-[2rem] overflow-hidden">
          <CardHeader className="p-6 border-b bg-slate-50/50">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input 
                placeholder="Cerca collega..." 
                className="pl-9 h-10 bg-white border-none shadow-inner rounded-xl text-xs"
                value={searchUser}
                onChange={e => setSearchUser(e.target.value)}
              />
            </div>
          </CardHeader>
          <ScrollArea className="flex-1">
            <div className="p-3 space-y-1">
              {/* Canale Ufficio & Admin */}
              {(() => {
                const groupUnread = getUnreadCountForThread('office-group');
                const isSelected = selectedReceiverId === 'office-group';
                return (
                  <button 
                    onClick={() => setSelectedReceiverId('office-group')}
                    className={cn(
                      "w-full flex items-center gap-3 p-4 rounded-2xl transition-all group relative",
                      isSelected ? "bg-primary text-white shadow-lg shadow-primary/20" : 
                      groupUnread > 0 ? "bg-blue-50 text-slate-900 ring-1 ring-blue-200" : "hover:bg-slate-50 text-slate-600"
                    )}
                  >
                    <div className={cn("p-2.5 rounded-xl shadow-sm", isSelected ? "bg-white/20" : groupUnread > 0 ? "bg-blue-600 text-white" : "bg-primary/10 text-primary")}>
                      <ShieldAlert className="h-5 w-5" />
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="font-black text-xs uppercase tracking-tight">Ufficio & Admin</p>
                        {groupUnread > 0 && !isSelected && <div className="h-2 w-2 rounded-full bg-blue-600 animate-pulse" />}
                      </div>
                      <p className={cn("text-[10px] font-bold truncate", isSelected ? "text-white/70" : "text-slate-400")}>Canale Comunicazioni</p>
                    </div>
                    {groupUnread > 0 && !isSelected && (
                      <Badge className="absolute top-2 right-2 bg-red-600 text-white border-none h-5 min-w-[20px] flex items-center justify-center text-[10px] font-black px-1 shadow-md">
                        {groupUnread}
                      </Badge>
                    )}
                  </button>
                );
              })()}

              <div className="py-4 px-4 flex items-center justify-between">
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Messaggi Diretti</p>
                <div className="h-px flex-1 bg-slate-100 ml-4" />
              </div>

              {filteredUsers.map(user => {
                const isSelected = selectedReceiverId === user.id;
                const unread = getUnreadCountForThread(user.id);
                return (
                  <button 
                    key={user.id}
                    onClick={() => setSelectedReceiverId(user.id)}
                    className={cn(
                      "w-full flex items-center gap-3 p-3 rounded-2xl transition-all relative group",
                      isSelected ? "bg-slate-100 text-slate-900 ring-1 ring-slate-200" : 
                      unread > 0 ? "bg-blue-50 text-slate-900 ring-1 ring-blue-100 shadow-sm" : "hover:bg-slate-50 text-slate-600"
                    )}
                  >
                    <div className="relative">
                      <Avatar className="h-10 w-10 border-2 border-white shadow-sm">
                        <AvatarImage src={user.avatar} />
                        <AvatarFallback className={cn("font-black text-xs", unread > 0 ? "bg-blue-600 text-white" : "bg-primary/5 text-primary")}>
                          {getInitials(user.name)}
                        </AvatarFallback>
                      </Avatar>
                      {unread > 0 && !isSelected && (
                        <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 bg-blue-600 border-2 border-white rounded-full animate-pulse" />
                      )}
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className={cn("font-bold text-xs uppercase truncate", unread > 0 ? "text-blue-700" : "text-slate-800")}>{user.name}</p>
                      </div>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">{user.role}</p>
                    </div>
                    {unread > 0 && !isSelected && (
                      <Badge className="absolute top-3 right-3 bg-red-600 text-white border-none h-5 min-w-[20px] flex items-center justify-center text-[10px] font-black px-1 shadow-md animate-in zoom-in">
                        {unread}
                      </Badge>
                    )}
                  </button>
                );
              })}
            </div>
          </ScrollArea>
        </Card>

        {/* Area Messaggi */}
        <Card className="flex-1 flex flex-col border-none shadow-2xl bg-white rounded-[2.5rem] overflow-hidden">
          <CardHeader className="p-6 border-b bg-slate-50/30 flex flex-row items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-primary/10 text-primary rounded-2xl shadow-sm">
                {selectedReceiverId === 'office-group' ? <ShieldAlert className="h-6 w-6" /> : <UserIcon className="h-6 w-6" />}
              </div>
              <div>
                <h3 className="text-xl font-black tracking-tight uppercase">
                  {selectedReceiverId === 'office-group' ? 'Canale Ufficio & Admin' : users.find(u => u.id === selectedReceiverId)?.name}
                </h3>
                <p className="text-[10px] font-black uppercase text-primary tracking-widest">
                  {selectedReceiverId === 'office-group' ? 'Segnalazioni e Rettifiche' : 'Chat Privata'}
                </p>
              </div>
            </div>
          </CardHeader>

          <ScrollArea className="flex-1 p-8 bg-slate-50/30">
            <div className="space-y-6">
              {currentThreadMessages.map((msg, idx) => {
                const isMe = msg.senderId === authUser?.uid;
                const isSystem = msg.systemType !== 'direct';
                
                return (
                  <div key={msg.id} className={cn("flex flex-col", isMe ? "items-end" : "items-start")}>
                    <div className={cn(
                      "max-w-[80%] p-5 rounded-[2rem] shadow-sm relative",
                      isMe ? "bg-primary text-white rounded-tr-none" : "bg-white text-slate-800 rounded-tl-none",
                      isSystem && !isMe && "bg-amber-50 border border-amber-100 text-amber-900"
                    )}>
                      {selectedReceiverId === 'office-group' && !isMe && (
                        <p className="text-[9px] font-black uppercase text-primary mb-2 flex items-center gap-1.5">
                          <UserIcon className="h-2.5 w-2.5" /> {msg.senderName}
                        </p>
                      )}
                      
                      {isSystem && (
                        <div className={cn("flex items-start gap-3 mb-3 p-3 rounded-2xl", isMe ? "bg-white/10" : "bg-white")}>
                          <div className={cn("p-2 rounded-xl shadow-sm", msg.systemType === 'rectification' ? "bg-amber-100 text-amber-600" : msg.systemType === 'suspension' ? "bg-red-100 text-red-600" : "bg-blue-100 text-blue-600")}>
                            {msg.systemType === 'rectification' ? <Clock className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                          </div>
                          <div>
                            <p className="text-[10px] font-black uppercase opacity-70">
                              {msg.systemType === 'rectification' ? 'Richiesta Rettifica Scadenza' : msg.systemType === 'suspension' ? 'Segnalazione Sospensione' : 'Notifica di Sistema'}
                            </p>
                            <p className="text-xs font-bold">{msg.metadata?.clientName || 'N/D'}</p>
                          </div>
                        </div>
                      )}

                      <p className="text-sm font-medium leading-relaxed whitespace-pre-wrap">{msg.text}</p>

                      {msg.attachment && (
                        <div className={cn(
                          "mt-3 p-3 rounded-2xl border flex items-center justify-between gap-4 cursor-pointer hover:bg-black/5 transition-colors",
                          isMe ? "bg-white/10 border-white/20" : "bg-slate-50 border-slate-100"
                        )} onClick={() => window.open(msg.attachment?.url, '_blank')}>
                          <div className="flex items-center gap-3">
                            <div className={cn("p-2 rounded-lg", isMe ? "bg-white/20" : "bg-primary/10 text-primary")}>
                              {msg.attachment.type.startsWith('image/') ? <ImageIcon className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                            </div>
                            <div className="flex flex-col min-w-0">
                              <span className="text-xs font-bold truncate max-w-[150px]">{msg.attachment.name}</span>
                              <span className="text-[9px] uppercase font-black opacity-60">{msg.attachment.size}</span>
                            </div>
                          </div>
                          <FileDown className="h-4 w-4 opacity-50" />
                        </div>
                      )}
                      
                      <div className={cn("flex items-center gap-2 mt-2", isMe ? "justify-end" : "justify-start")}>
                        <span className={cn("text-[9px] font-black uppercase opacity-50")}>
                          {format(parseISO(msg.createdAt), 'HH:mm')}
                        </span>
                        {isMe && (
                          <div className="flex items-center gap-0.5">
                            {msg.isRead ? <CheckCheck className="h-3 w-3 text-white/70" /> : <Check className="h-3 w-3 text-white/50" />}
                            <span className="text-[8px] uppercase font-black opacity-70">{msg.isRead ? 'Letto' : 'Inviato'}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={scrollRef} />
            </div>
          </ScrollArea>

          <div className="p-6 border-t bg-white space-y-4">
            {selectedFile && (
              <div className="flex items-center justify-between p-3 bg-primary/5 border border-primary/10 rounded-2xl animate-in slide-in-from-bottom-2">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary text-white rounded-xl">
                    {selectedFile.type.startsWith('image/') ? <ImageIcon className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                  </div>
                  <div>
                    <p className="text-xs font-black uppercase truncate max-w-[200px]">{selectedFile.name}</p>
                    <p className="text-[10px] font-bold text-muted-foreground uppercase">{(selectedFile.size / 1024).toFixed(1)} KB</p>
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setSelectedFile(null)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
            )}

            <div className="flex gap-3 bg-slate-50 p-2 rounded-[2rem] border focus-within:ring-2 ring-primary/10 transition-all shadow-inner">
              <input 
                type="file" 
                className="hidden" 
                ref={fileInputRef} 
                onChange={handleFileSelect}
              />
              <Button 
                variant="ghost" 
                size="icon" 
                className="h-12 w-12 rounded-full text-slate-400 hover:text-primary hover:bg-primary/5"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
              >
                <Paperclip className="h-5 w-5" />
              </Button>
              <Input 
                placeholder="Scrivi un messaggio o allega un file..." 
                className="flex-1 border-none bg-transparent shadow-none focus-visible:ring-0 text-sm font-medium"
                value={messageText}
                onChange={e => setMessageText(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !isUploading && handleSend()}
                disabled={isUploading}
              />
              <Button 
                onClick={handleSend}
                disabled={(!messageText.trim() && !selectedFile) || isUploading}
                className="h-12 w-12 rounded-full shadow-lg shadow-primary/20"
              >
                {isUploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
