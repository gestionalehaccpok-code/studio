
"use client";

import React, { createContext, useContext, useMemo, useCallback, useEffect, useRef } from 'react';
import { ChatMessage } from '@/lib/types';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, addDoc, doc, query, orderBy, writeBatch } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

interface ChatContextType {
  messages: ChatMessage[];
  unreadCount: number;
  isLoading: boolean;
  sendMessage: (receiverId: string, text: string, type?: ChatMessage['systemType'], metadata?: any, attachment?: ChatMessage['attachment']) => void;
  markThreadAsRead: (threadId: string) => Promise<void>;
  getUnreadCountForThread: (threadId: string) => number;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

const NOTIFICATION_SOUND_URL = 'https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3';

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const firestore = useFirestore();
  const { user: authUser } = useUser();
  const prevMessagesCount = useRef<number>(0);
  const isFirstLoad = useRef<boolean>(true);

  const messagesQuery = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return query(collection(firestore, 'chats'), orderBy('createdAt', 'asc'));
  }, [firestore, authUser]);

  const { data: messages, isLoading } = useCollection<ChatMessage>(messagesQuery);

  // Gestione notifica sonora per nuovi messaggi in arrivo
  useEffect(() => {
    if (!messages || isLoading || !authUser) return;

    if (isFirstLoad.current) {
      prevMessagesCount.current = messages.length;
      isFirstLoad.current = false;
      return;
    }

    if (messages.length > prevMessagesCount.current) {
      const lastMessage = messages[messages.length - 1];
      const isForMe = lastMessage.receiverId === authUser.uid;
      
      if (lastMessage && lastMessage.senderId !== authUser.uid && isForMe && !lastMessage.isRead) {
        const audio = new Audio(NOTIFICATION_SOUND_URL);
        audio.volume = 0.4;
        audio.play().catch(() => {});
      }
    }

    prevMessagesCount.current = messages.length;
  }, [messages, isLoading, authUser]);

  const sendMessage = useCallback((
    receiverId: string, 
    text: string, 
    type: ChatMessage['systemType'] = 'direct', 
    metadata?: any,
    attachment?: ChatMessage['attachment']
  ) => {
    if (!firestore || !authUser) return;
    
    const chatsRef = collection(firestore, 'chats');
    
    const data: any = {
      senderId: authUser.uid,
      senderName: authUser.displayName || authUser.email?.split('@')[0] || 'Utente',
      receiverId,
      text: text || "",
      createdAt: new Date().toISOString(),
      isRead: false,
      systemType: type,
    };

    if (metadata) data.metadata = metadata;
    if (attachment) data.attachment = attachment;

    addDoc(chatsRef, data).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: chatsRef.path,
        operation: 'create',
        requestResourceData: data,
      }));
    });
  }, [firestore, authUser]);

  const markThreadAsRead = useCallback(async (threadId: string) => {
    if (!firestore || !authUser || !messages) return;

    // Filtra solo i messaggi non letti inviati dall'interlocutore selezionato a me
    const unreadInThread = messages.filter(m => 
      !m.isRead && m.senderId === threadId && m.receiverId === authUser.uid
    );

    if (unreadInThread.length === 0) return;

    const batch = writeBatch(firestore);
    unreadInThread.forEach(m => {
      const docRef = doc(firestore, 'chats', m.id);
      batch.update(docRef, { isRead: true });
    });

    try {
      await batch.commit();
    } catch (err) {
      console.error("Errore nel marcare i messaggi come letti:", err);
    }
  }, [firestore, authUser, messages]);

  const unreadCount = useMemo(() => {
    if (!messages || !authUser) return 0;
    return messages.filter(m => !m.isRead && m.receiverId === authUser.uid).length;
  }, [messages, authUser]);

  const getUnreadCountForThread = useCallback((threadId: string) => {
    if (!messages || !authUser) return 0;
    return messages.filter(m => !m.isRead && m.senderId === threadId && m.receiverId === authUser.uid).length;
  }, [messages, authUser]);

  return (
    <ChatContext.Provider value={{ 
      messages: messages || [], 
      unreadCount, 
      isLoading, 
      sendMessage, 
      markThreadAsRead,
      getUnreadCountForThread 
    }}>
      {children}
    </ChatContext.Provider>
  );
}

export function useChat() {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
}
