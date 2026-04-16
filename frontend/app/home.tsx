// app/home.tsx
// Redirect to tabs - kept for backwards compatibility
import { Redirect } from 'expo-router';

export default function HomeRedirect() {
  return <Redirect href="/(tabs)" />;
}
