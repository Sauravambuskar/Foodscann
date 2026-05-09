import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  ShoppingCart,
  MenuSquare,
  Users,
  UtensilsCrossed,
  Settings,
  Bell,
  LogOut,
  Menu as MenuIcon
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const isPOS = location === "/";

  if (isPOS) {
    return <div className="h-screen w-full flex flex-col bg-gray-50">{children}</div>;
  }

  return (
    <div className="flex h-screen w-full bg-gray-50">
      <aside className="w-64 bg-white border-r flex flex-col">
        <div className="p-6 border-b flex items-center gap-3">
          <UtensilsCrossed className="h-8 w-8 text-primary" />
          <span className="font-bold text-xl tracking-tight">FoodScan</span>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <Link href="/">
            <Button
              variant={location === "/" ? "default" : "ghost"}
              className="w-full justify-start gap-3"
            >
              <ShoppingCart className="h-5 w-5" />
              POS
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button
              variant={location === "/dashboard" ? "default" : "ghost"}
              className="w-full justify-start gap-3"
            >
              <LayoutDashboard className="h-5 w-5" />
              Dashboard
            </Button>
          </Link>
          <Link href="/orders">
            <Button
              variant={location.startsWith("/orders") ? "default" : "ghost"}
              className="w-full justify-start gap-3"
            >
              <MenuSquare className="h-5 w-5" />
              Orders
            </Button>
          </Link>
          <Link href="/menu">
            <Button
              variant={location.startsWith("/menu") ? "default" : "ghost"}
              className="w-full justify-start gap-3"
            >
              <MenuSquare className="h-5 w-5" />
              Menu
            </Button>
          </Link>
          <Link href="/tables">
            <Button
              variant={location.startsWith("/tables") ? "default" : "ghost"}
              className="w-full justify-start gap-3"
            >
              <Users className="h-5 w-5" />
              Tables
            </Button>
          </Link>
        </nav>
        <div className="p-4 border-t">
          <Button variant="ghost" className="w-full justify-start gap-3 text-red-500 hover:text-red-600 hover:bg-red-50">
            <LogOut className="h-5 w-5" />
            Logout
          </Button>
        </div>
      </aside>
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="h-16 bg-white border-b flex items-center justify-between px-6 shrink-0">
          <h1 className="font-semibold text-lg capitalize">{location.replace("/", "") || "Dashboard"}</h1>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon">
              <Bell className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-3 border-l pl-4">
              <div className="text-right">
                <p className="text-sm font-medium">Hello Farha Israt</p>
                <p className="text-xs text-muted-foreground">Admin</p>
              </div>
              <Avatar>
                <AvatarFallback>FI</AvatarFallback>
              </Avatar>
            </div>
          </div>
        </header>
        <div className="flex-1 overflow-auto p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
