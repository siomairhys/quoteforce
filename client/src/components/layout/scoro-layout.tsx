import ScoroNavigation from "./scoro-navigation";

interface ScoroLayoutProps {
  children: React.ReactNode;
}

export default function ScoroLayout({ children }: ScoroLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <ScoroNavigation />
      <main className="mx-auto px-6 py-6">
        {children}
      </main>
    </div>
  );
}
