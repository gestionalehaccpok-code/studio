
"use client";

import React, { createContext, useContext, useMemo, useCallback, useEffect, useRef } from 'react';
import { ChatMessage, User } from '@/lib/types';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, updateDoc, query, orderBy, writeBatch } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

interface ChatContextType {
  messages: ChatMessage[];
  unreadCount: number;
  isLoading: boolean;
  sendMessage: (receiverId: string, text: string, type?: ChatMessage['systemType'], metadata?: any, attachment?: ChatMessage['attachment']) => void;
  markAsRead: (messageId: string) => void;
  markThreadAsRead: (threadId: string) => Promise<void>;
  getUnreadCountForThread: (threadId: string) => number;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

// URL per un suono di notifica professionale e discreto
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

  // Gestione Segnale Sonoro
  useEffect(() => {
    if (!messages || isLoading || !authUser) return;

    // Se è il primo caricamento, memorizziamo solo il numero di messaggi esistenti senza suonare
    if (isFirstLoad.current) {
      prevMessagesCount.current = messages.length;
      isFirstLoad.current = false;
      return;
    }

    // Se il numero di messaggi è aumentato
    if (messages.length > prevMessagesCount.current) {
      const lastMessage = messages[messages.length - 1];
      
      // Suoniamo solo se il messaggio non è dell'utente corrente e se è destinato a noi o al gruppo ufficio
      const isForMe = lastMessage.receiverId === authUser.uid || (lastMessage.receiverId === 'office-group' && lastMessage.senderId !== authUser.uid);
      
      if (lastMessage && lastMessage.senderId !== authUser.uid && isForMe && !lastMessage.isRead) {
        const audio = new Audio(NOTIFICATION_SOUND_URL);
        audio.volume = 0.4;
        audio.play().catch(err => {
          // I browser bloccano l'audio se non c'è stata interazione previa dell'utente
          console.log("Audio notifica bloccato (richiesta interazione utente)");
        });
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
    
    const id = `MSG-${Date.now()}`;
    const docRef = doc(firestore, 'chats', id);
    
    const data: any = {
      id,
      senderId: authUser.uid,
      senderName: authUser.displayName || authUser.email?.split('@')[0] || 'Utente',
      receiverId,
      text: text || "",
      createdAt: new Date().toISOString(),
      isRead: false,
      systemType: type,
    };

    if (metadata !== undefined && metadata !== null) {
      data.metadata = metadata;
    }
    
    if (attachment !== undefined && attachment !== null) {
      data.attachment = attachment;
    }

    setDoc(docRef, data).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'create',
        requestResourceData: data,
      }));
    });
  }, [firestore, authUser]);

  const markAsRead = useCallback((messageId: string) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'chats', messageId);
    updateDoc(docRef, { isRead: true }).catch(() => {});
  }, [firestore]);

  const markThreadAsRead = useCallback(async (threadId: string) => {
    if (!firestore || !authUser || !messages) return;

    const unreadInThread = messages.filter(m => 
      !m.isRead && 
      (
        (threadId === 'office-group' && m.receiverId === 'office-group' && m.senderId !== authUser.uid) ||
        (threadId !== 'office-group' && m.senderId === threadId && m.receiverId === authUser.uid)
      )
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
      console.error("Error marking thread as read:", err);
    }
  }, [firestore, authUser, messages]);

  const unreadCount = useMemo(() => {
    if (!messages || !authUser) return 0;
    return messages.filter(m => !m.isRead && (m.receiverId === authUser.uid || (m.receiverId === 'office-group' && m.senderId !== authUser.uid))).length;
  }, [messages, authUser]);

  const getUnreadCountForThread = useCallback((threadId: string) => {
    if (!messages || !authUser) return 0;
    
    if (threadId === 'office-group') {
      return messages.filter(m => !m.isRead && m.receiverId === 'office-group' && m.senderId !== authUser.uid).length;
    }
    
    return messages.filter(m => !m.isRead && m.senderId === threadId && m.receiverId === authUser.uid).length;
  }, [messages, authUser]);

  return (
    <ChatContext.Provider value={{ 
      messages: messages || [], 
      unreadCount, 
      isLoading, 
      sendMessage, 
      markAsRead, 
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
