import { hiddenMeta } from "@/lib/seo";

export const metadata = hiddenMeta("Join this voice room");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
