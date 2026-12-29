import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "Live Voice Chat Rooms to Practice Languages | DunyaTalk",
  description: "See which voice rooms are open right now, with their language, level and topic. Join free in your browser, muted at first, or open your own room.",
  path: "/rooms",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
