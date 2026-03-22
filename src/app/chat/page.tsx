
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Sezione Chat rimossa come richiesto.
 * I messaggi sono stati sostituiti dal Centro Notifiche centralizzato.
 */
export default function ChatPage() {
  const router = useRouter();

  useEffect(() => {
    router.push("/dashboard");
  }, [router]);

  return null;
}
