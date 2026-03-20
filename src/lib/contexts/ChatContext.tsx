
"use client";

import React, { createContext, useContext, useMemo, useCallback, useEffect, useRef } from 'react';
import { ChatMessage, User } from '@/lib/types';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, updateDoc, query, orderBy } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

interface ChatContextType {
  messages: ChatMessage[];
  unreadCount: number;
  isLoading: boolean;
  sendMessage: (receiverId: string, text: string, type?: ChatMessage['systemType'], metadata?: any, attachment?: ChatMessage['attachment']) => void;
  markAsRead: (messageId: string) => void;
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
    if (!messages || isLoading) return;

    // Se è il primo caricamento, memorizziamo solo il numero di messaggi esistenti senza suonare
    if (isFirstLoad.current) {
      prevMessagesCount.current = messages.length;
      isFirstLoad.current = false;
      return;
    }

    // Se il numero di messaggi è aumentato
    if (messages.length > prevMessagesCount.current) {
      const lastMessage = messages[messages.length - 1];
      
      // Suoniamo solo se il messaggio non è dell'utente corrente
      if (lastMessage && lastMessage.senderId !== authUser?.uid) {
        const audio = new Audio(NOTIFICATION_SOUND_URL);
        audio.volume = 0.5; // Volume moderato per ambiente ufficio
        audio.play().catch(err => {
          // I browser bloccano l'audio se non c'è stata interazione previa dell'utente
          console.log("Audio notifica bloccato dal browser (richiesta interazione utente)");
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

  const markAsRead = (messageId: string) => {
    if (!firestore) return;
    const docRef = doc(firestore, 'chats', messageId);
    updateDoc(docRef, { isRead: true }).catch(async () => {
      errorEmitter.emit('permission-error', new FirestorePermissionError({
        path: docRef.path,
        operation: 'update',
        requestResourceData: { isRead: true },
      }));
    });
  };

  const unreadCount = useMemo(() => {
    if (!messages || !authUser) return 0;
    return messages.filter(m => !m.isRead && (m.receiverId === authUser.uid || m.receiverId === 'office-group')).length;
  }, [messages, authUser]);

  return (
    <ChatContext.Provider value={{ messages: messages || [], unreadCount, isLoading, sendMessage, markAsRead }}>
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
