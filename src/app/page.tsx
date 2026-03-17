import { redirect } from 'next/navigation';

export default function HomePage() {
  // For now, always redirect to login.
  // In a real app, you'd check auth status.
  redirect('/login');
  return null; // redirect() throws an error, so this won't be reached.
}
