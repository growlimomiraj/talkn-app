import { hiddenMeta } from "@/lib/seo";

export const metadata = hiddenMeta("Profile");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
