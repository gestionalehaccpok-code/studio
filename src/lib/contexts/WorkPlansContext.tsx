
"use client";

import React from 'react';

// Questo contesto è stato rimosso. File mantenuto come segnaposto per evitare errori di importazione mancante durante la pulizia.
export function WorkPlansProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export function useWorkPlans() {
  return {
    workPlans: [],
    isLoading: false,
    addWorkPlan: () => {},
    updateWorkPlan: () => {},
    deleteWorkPlan: () => {}
  };
}
