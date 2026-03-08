import { Link, useLocation } from "wouter";
import { LayoutDashboard, Users, Wifi, Bot, WifiOff } from "lucide-react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { useWhatsAppStatus } from "@/hooks/use-whatsapp";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { data: status } = useWhatsAppStatus();

  const isConnected = status?.status === "connected";

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/chats", label: "Chats", icon: Users },
    { href: "/connect", label: "Connect", icon: Wifi },
  ];

  return (
    <div className="min-h-screen flex bg-background">
      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 w-64 border-r border-border/50 bg-sidebar hidden md:flex flex-col z-40">
        <div className="p-8 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center shadow-lg text-primary-foreground">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold leading-tight text-sidebar-foreground">WhatsAgent</h1>
            <p className="text-xs text-sidebar-foreground/60 font-medium uppercase tracking-wider">AI Summarizer</p>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-1">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-150 group font-medium text-sm",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                )}
                data-testid={`link-nav-${item.label.toLowerCase()}`}
              >
                <item.icon className="w-5 h-5" />
                {item.label}
                {item.href === "/connect" && (
                  <span className="ml-auto">
                    <span className={cn(
                      "inline-flex h-2 w-2 rounded-full",
                      isConnected ? "bg-green-500" : "bg-muted-foreground/40"
                    )} />
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-6">
          <div className="bg-sidebar-accent/50 rounded-2xl p-4 border border-sidebar-border text-sm">
            <p className="text-sidebar-foreground/60 mb-2 text-xs uppercase tracking-wide font-medium">Status</p>
            <div className="flex items-center gap-2">
              {isConnected ? (
                <>
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500"></span>
                  </span>
                  <span className="text-sidebar-foreground font-medium text-xs">
                    {status?.name || "Connected"}
                  </span>
                </>
              ) : (
                <>
                  <WifiOff className="w-3.5 h-3.5 text-sidebar-foreground/40" />
                  <span className="text-sidebar-foreground/60 text-xs">Not connected</span>
                </>
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="flex flex-col flex-1 md:pl-64">
        <header className="md:hidden sticky top-0 z-40 border-b border-border/50 bg-sidebar px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground">
              <Bot className="w-5 h-5" />
            </div>
            <h1 className="text-lg font-bold text-sidebar-foreground">WhatsAgent</h1>
          </div>
          <nav className="flex items-center gap-3">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "transition-colors",
                  location === item.href ? "text-primary" : "text-sidebar-foreground/60"
                )}
              >
                <item.icon className="w-5 h-5" />
              </Link>
            ))}
          </nav>
        </header>

        <main className="flex-1 p-6 md:p-10 max-w-5xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
