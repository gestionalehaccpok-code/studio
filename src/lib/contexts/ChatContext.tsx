
"use client";

import React, { createContext, useContext, useMemo, useCallback } from 'react';
import { ChatMessage, User } from '@/lib/types';
import { useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, updateDoc, writeBatch, query, orderBy } from 'firebase/firestore';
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

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const firestore = useFirestore();
  const { user: authUser } = useUser();

  const messagesQuery = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return query(collection(firestore, 'chats'), orderBy('createdAt', 'asc'));
  }, [firestore, authUser]);

  const { data: messages, isLoading } = useCollection<ChatMessage>(messagesQuery);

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
    
    // Costruiamo l'oggetto dati evitando chiavi con valore 'undefined'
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

    // Aggiungiamo i campi opzionali solo se definiti e non nulli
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
