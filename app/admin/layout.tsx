import { hiddenMeta } from "@/lib/seo";

export const metadata = hiddenMeta("Moderation");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
