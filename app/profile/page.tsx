import Profile from "@/components/profile/profile";
import Reveal from "@/components/ui/Reveal";

export default function ProfilePage() {
  return (
    <main className="flex min-h-full items-start justify-center px-4 py-10">
      <Reveal className="w-full max-w-md" delay={1000}>
        <Profile />
      </Reveal>
    </main>
  );
}
