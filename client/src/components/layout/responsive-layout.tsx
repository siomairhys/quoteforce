import Sidebar, { MobileNav } from "./sidebar";

interface ResponsiveLayoutProps {
  children: React.ReactNode;
}

export default function ResponsiveLayout({ children }: ResponsiveLayoutProps) {
  return (
    <div className="flex h-screen">
      {/* Desktop Sidebar */}
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile Header with Navigation */}
        <div className="md:hidden bg-card border-b border-border p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-6 h-6 bg-primary rounded flex items-center justify-center">
                <span className="text-primary-foreground text-xs font-bold">Q</span>
              </div>
              <h1 className="text-lg font-semibold">QuoteBuilder Pro</h1>
            </div>
            <MobileNav />
          </div>
        </div>
        
        {/* Main Content */}
        {children}
      </div>
    </div>
  );
}