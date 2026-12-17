import type { Metadata } from "next";
import { AdminLogin } from "@/components/admin/AdminLogin";

export const metadata: Metadata = { title: "Admin · Al-Amira", robots: { index: false } };

export default function AdminLoginPage() {
  return <AdminLogin />;
}
