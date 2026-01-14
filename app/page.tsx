import { redirect } from "next/navigation";

// This is a fallback - middleware handles the actual auth-aware redirect test
export default function Home() {
  redirect("/login");
}
