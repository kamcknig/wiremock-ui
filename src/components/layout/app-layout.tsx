import { Outlet, NavLink } from "react-router";
import { FileJson, Radio } from "lucide-react";
import { ConnectionStatus } from "@/components/connection-status";
import { cn } from "@/lib/utils";

/**
 * Main application layout with sidebar navigation and content area.
 */
export function AppLayout() {
  const navItems = [
    { to: "/mappings", label: "Mappings", icon: FileJson },
    { to: "/requests", label: "Requests", icon: Radio },
  ];

  return (
    <div className="flex h-screen">
      <aside className="w-60 border-r bg-muted/40 flex flex-col">
        <div className="p-4 border-b">
          <h1 className="text-lg font-semibold">WireMock UI</h1>
        </div>
        <nav className="flex-1 p-2 space-y-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "hover:bg-muted"
                )
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t">
          <ConnectionStatus />
        </div>
      </aside>
      <main className="flex-1 overflow-auto p-6">
        <Outlet />
      </main>
    </div>
  );
}
