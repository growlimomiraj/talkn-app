import { hiddenMeta } from "@/lib/seo";

export const metadata = hiddenMeta("Reset your password");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
