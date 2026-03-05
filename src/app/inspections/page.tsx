
"use client";

import { redirect } from "next/navigation";
import { useEffect } from "react";

export default function InspectionsRedirect() {
  useEffect(() => {
    redirect("/laboratory");
  }, []);
  return null;
}
