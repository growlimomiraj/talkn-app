import { hiddenMeta } from "@/lib/seo";

export const metadata = hiddenMeta("Lounge");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
