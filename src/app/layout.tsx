import type {Metadata} from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster";
import { JobsProvider } from "@/lib/contexts/JobsContext";
import { LabProvider } from "@/lib/contexts/LabContext";
import { ClientsProvider } from "@/lib/contexts/ClientsContext";
import { ServicesProvider } from "@/lib/contexts/ServicesContext";
import { UsersProvider } from "@/lib/contexts/UsersContext";
import { NotificationsProvider } from "@/lib/contexts/NotificationsContext";
import { UtilityProvider } from "@/lib/contexts/UtilityContext";
import { InspectionsProvider } from "@/lib/contexts/InspectionsContext";
import { QuotesProvider } from "@/lib/contexts/QuotesContext";
import { FirebaseClientProvider } from '@/firebase/client-provider';

export const metadata: Metadata = {
  title: 'Vinsystem 2.0 AI - Chemichal SpA Solutions',
  description: 'Gestione intelligente di lavorazioni, contratti e verbali tecnici per Chemichal SpA.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="it" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=PT+Sans:wght@400;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <FirebaseClientProvider>
          <UsersProvider>
            <ClientsProvider>
              <ServicesProvider>
                <JobsProvider>
                  <InspectionsProvider>
                    <LabProvider>
                      <NotificationsProvider>
                        <UtilityProvider>
                          <QuotesProvider>
                            {children}
                            <Toaster />
                          </QuotesProvider>
                        </UtilityProvider>
                      </NotificationsProvider>
                    </LabProvider>
                  </InspectionsProvider>
                </JobsProvider>
              </ServicesProvider>
            </ClientsProvider>
          </UsersProvider>
        </FirebaseClientProvider>
      </body>
    </html>
  );
}
