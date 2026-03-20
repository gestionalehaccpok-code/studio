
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
  Briefcase
} from "lucide-react";
import { useState, useMemo, useEffect, useRef } from "react";
import { useChat } from "@/lib/contexts/ChatContext";
import { useUsers } from "@/lib/contexts/UsersContext";
import { useUser } from "@/firebase";
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";
import { ChatMessage, User } from "@/lib/types";

export default function ChatPage() {
  const { messages, sendMessage, markAsRead } = useChat();
  const { users } = useUsers();
  const { user: authUser } = useUser();
  
  const [selectedReceiverId, setSelectedReceiverId] = useState<string>('office-group');
  const [messageText, setMessageText] = useState("");
  const [searchUser, setSearchUser] = useState("");
  
  const scrollRef = useRef<HTMLDivElement>(null);

  const currentUserProfile = useMemo(() => {
    if (!authUser) return null;
    return users.find(u => u.id === authUser.uid) || users.find(u => u.email.toLowerCase() === authUser.email?.toLowerCase());
  }, [authUser, users]);

  const filteredUsers = useMemo(() => {
    return users.filter(u => 
      u.id !== authUser?.uid && 
      u.name.toLowerCase().includes(searchUser.toLowerCase())
    );
  }, [users, authUser, searchUser]);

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
    const unreadInThread = currentThreadMessages.filter(m => !m.isRead && m.receiverId === authUser?.uid);
    unreadInThread.forEach(m => markAsRead(m.id));
  }, [currentThreadMessages, authUser]);

  const handleSend = () => {
    if (!messageText.trim()) return;
    sendMessage(selectedReceiverId, messageText);
    setMessageText("");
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
              <button 
                onClick={() => setSelectedReceiverId('office-group')}
                className={cn(
                  "w-full flex items-center gap-3 p-4 rounded-2xl transition-all group",
                  selectedReceiverId === 'office-group' ? "bg-primary text-white shadow-lg shadow-primary/20" : "hover:bg-slate-50 text-slate-600"
                )}
              >
                <div className={cn("p-2.5 rounded-xl shadow-sm", selectedReceiverId === 'office-group' ? "bg-white/20" : "bg-primary/10 text-primary")}>
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div className="flex-1 text-left min-w-0">
                  <p className="font-black text-xs uppercase tracking-tight">Ufficio & Admin</p>
                  <p className={cn("text-[10px] font-bold truncate", selectedReceiverId === 'office-group' ? "text-white/70" : "text-slate-400")}>Canale Comunicazioni</p>
                </div>
              </button>

              <div className="py-4 px-4"><p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Messaggi Diretti</p></div>

              {filteredUsers.map(user => {
                const isSelected = selectedReceiverId === user.id;
                return (
                  <button 
                    key={user.id}
                    onClick={() => setSelectedReceiverId(user.id)}
                    className={cn(
                      "w-full flex items-center gap-3 p-3 rounded-2xl transition-all",
                      isSelected ? "bg-slate-100 text-slate-900 ring-1 ring-slate-200" : "hover:bg-slate-50 text-slate-600"
                    )}
                  >
                    <Avatar className="h-10 w-10 border-2 border-white shadow-sm">
                      <AvatarImage src={user.avatar} />
                      <AvatarFallback className="bg-primary/5 text-primary font-black text-xs">{getInitials(user.name)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 text-left min-w-0">
                      <p className="font-bold text-xs uppercase truncate">{user.name}</p>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">{user.role}</p>
                    </div>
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
                          <div className={cn("p-2 rounded-xl shadow-sm", msg.systemType === 'rectification' ? "bg-amber-100 text-amber-600" : "bg-red-100 text-red-600")}>
                            {msg.systemType === 'rectification' ? <Clock className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
                          </div>
                          <div>
                            <p className="text-[10px] font-black uppercase opacity-70">
                              {msg.systemType === 'rectification' ? 'Richiesta Rettifica Scadenza' : 'Segnalazione Sospensione'}
                            </p>
                            <p className="text-xs font-bold">{msg.metadata?.clientName || 'N/D'}</p>
                          </div>
                        </div>
                      )}

                      <p className="text-sm font-medium leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                      
                      <div className={cn("flex items-center gap-2 mt-2", isMe ? "justify-end" : "justify-start")}>
                        <span className={cn("text-[9px] font-black uppercase opacity-50")}>
                          {format(parseISO(msg.createdAt), 'HH:mm')}
                        </span>
                        {isMe && <Badge className="bg-white/20 text-[8px] h-4 border-none uppercase font-black">{msg.isRead ? 'Letto' : 'Inviato'}</Badge>}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={scrollRef} />
            </div>
          </ScrollArea>

          <div className="p-6 border-t bg-white">
            <div className="flex gap-3 bg-slate-50 p-2 rounded-[2rem] border focus-within:ring-2 ring-primary/10 transition-all shadow-inner">
              <Input 
                placeholder="Scrivi un messaggio o incolla dati..." 
                className="flex-1 border-none bg-transparent shadow-none focus-visible:ring-0 text-sm font-medium"
                value={messageText}
                onChange={e => setMessageText(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSend()}
              />
              <Button 
                onClick={handleSend}
                disabled={!messageText.trim()}
                className="h-12 w-12 rounded-full shadow-lg shadow-primary/20"
              >
                <Send className="h-5 w-5" />
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </DashboardLayout>
  );
}
