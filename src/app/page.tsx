import { redirect } from 'next/navigation';

export default function Home() {
  // Simple redirect to dashboard as initial entry point
  redirect('/dashboard');
  return null;
}