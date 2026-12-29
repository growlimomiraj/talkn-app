import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Contact Us | DunyaTalk",
  description: "Send a question, a problem or an idea to the DunyaTalk team.",
  path: "/contact",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
