import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AppShell from "@/components/AppShell";

export default async function AppLayout({ children }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Przekazujemy tylko serializowalne pola do komponentu klienta
  const safeUser = {
    id: user.id,
    email: user.email,
    user_metadata: user.user_metadata || {},
  };

  return <AppShell user={safeUser}>{children}</AppShell>;
}
