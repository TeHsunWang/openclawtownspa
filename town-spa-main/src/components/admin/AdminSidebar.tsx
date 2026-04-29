import { NavLink } from "@/components/NavLink";
import { useLocation } from "react-router-dom";
import {
  LayoutDashboard, CalendarDays, Calendar, Sparkles,
  Users, UserCheck, BarChart3, Building2, Settings, LogOut, TrendingUp,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";

interface AdminSidebarProps {
  isSuperAdmin: boolean;
  onSignOut: () => void;
  onSectionChange: (section: string) => void;
  activeSection: string;
}

const mainNavItems = [
  { title: "Dashboard", icon: LayoutDashboard, section: "dashboard" },
  { title: "Schedule", icon: Calendar, section: "schedule" },
  { title: "Bookings History", icon: CalendarDays, section: "bookings" },
  { title: "Services", icon: Sparkles, section: "services", superAdminOnly: true },
  { title: "Staff", icon: Users, section: "staff" },
  { title: "Staff Performance", icon: TrendingUp, section: "staff-performance" },
  { title: "Customers", icon: UserCheck, section: "customers" },
  { title: "Reports", icon: BarChart3, section: "reports" },
  { title: "Locations", icon: Building2, section: "locations", superAdminOnly: true },
];

const AdminSidebar = ({ isSuperAdmin, onSignOut, onSectionChange, activeSection }: AdminSidebarProps) => {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";

  const visibleItems = mainNavItems.filter(item => !item.superAdminOnly || isSuperAdmin);

  return (
    <Sidebar collapsible="icon" className="border-r border-border">
      <div className="h-16 flex items-center px-4 border-b border-border shrink-0">
        {!collapsed && (
          <span className="text-lg font-medium tracking-wide" style={{ fontFamily: "'Cormorant', serif" }}>
            Town SPA
          </span>
        )}
        {collapsed && (
          <span className="text-lg font-bold text-primary mx-auto">T</span>
        )}
      </div>

      <SidebarContent className="pt-2">
        <SidebarGroup>
          <SidebarGroupLabel className="text-[10px] uppercase tracking-widest text-muted-foreground/70">
            Main
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {visibleItems.map((item) => (
                <SidebarMenuItem key={item.section}>
                  <SidebarMenuButton
                    asChild
                    isActive={activeSection === item.section}
                    tooltip={item.title}
                  >
                    <button
                      onClick={() => onSectionChange(item.section)}
                      className={`flex items-center gap-3 w-full px-3 py-2 rounded-md text-sm transition-colors ${
                        activeSection === item.section
                          ? "bg-primary/10 text-primary font-medium"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      }`}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span>{item.title}</span>}
                    </button>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-border p-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild tooltip="Sign Out">
              <button
                onClick={onSignOut}
                className="flex items-center gap-3 w-full px-3 py-2 rounded-md text-sm text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                {!collapsed && <span>Sign Out</span>}
              </button>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
};

export default AdminSidebar;
