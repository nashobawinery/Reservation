import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { AuthGuard } from "@/components/auth-guard";
import Landing from "@/pages/landing";
import Booking from "@/pages/booking";
import Checkout from "@/pages/checkout";
import Confirmation from "@/pages/confirmation";
import AdminHome from "@/pages/admin-home";
import AdminExperiences from "@/pages/admin-experiences";
import AdminLocations from "@/pages/admin-locations";
import AdminLocationDetail from "@/pages/admin-location-detail";
import AdminFlowSettings from "@/pages/admin-flow-settings";
import AdminPrivateEvents from "@/pages/admin-private-events";
import AdminSpecialDates from "@/pages/admin-special-dates";
import AdminCalendar from "@/pages/admin-calendar";
import AdminReservations from "@/pages/admin-reservations";
import AdminSettings from "@/pages/admin-settings";
import AdminDocumentation from "@/pages/admin-documentation";
import AdminCustomers from "@/pages/admin-customers";
import AdminCustomerDetail from "@/pages/admin-customer-detail";
import AdminUsers from "@/pages/admin-users";
import AdminClubs from "@/pages/admin-clubs";
import NotFound from "@/pages/not-found";

function AdminLayout({ children }: { children: React.ReactNode }) {
  const sidebarStyle = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <AuthGuard>
      <SidebarProvider style={sidebarStyle as React.CSSProperties}>
        <div className="flex h-screen w-full">
          <AppSidebar />
          <div className="flex flex-col flex-1 overflow-hidden">
            <header className="flex items-center justify-between p-4 border-b">
              <SidebarTrigger data-testid="button-sidebar-toggle" />
            </header>
            <main className="flex-1 overflow-auto p-8">
              {children}
            </main>
          </div>
        </div>
      </SidebarProvider>
    </AuthGuard>
  );
}

function AppContent() {
  return (
    <>
      <Switch>
        {/* Public routes */}
        <Route path="/" component={Landing} />
        <Route path="/book/:id" component={Booking} />
        <Route path="/checkout/:id" component={Checkout} />
        <Route path="/confirmation/:id" component={Confirmation} />
        
        {/* Admin routes with layout */}
        <Route path="/admin">
          <AdminLayout><AdminHome /></AdminLayout>
        </Route>
        <Route path="/admin/experiences">
          <AdminLayout><AdminExperiences /></AdminLayout>
        </Route>
        <Route path="/admin/locations">
          <AdminLayout><AdminLocations /></AdminLayout>
        </Route>
        <Route path="/admin/locations/:id">
          <AdminLayout><AdminLocationDetail /></AdminLayout>
        </Route>
        <Route path="/admin/flow-settings">
          <AdminLayout><AdminFlowSettings /></AdminLayout>
        </Route>
        <Route path="/admin/private-events">
          <AdminLayout><AdminPrivateEvents /></AdminLayout>
        </Route>
        <Route path="/admin/special-dates">
          <AdminLayout><AdminSpecialDates /></AdminLayout>
        </Route>
        <Route path="/admin/calendar">
          <AdminLayout><AdminCalendar /></AdminLayout>
        </Route>
        <Route path="/admin/reservations">
          <AdminLayout><AdminReservations /></AdminLayout>
        </Route>
        <Route path="/admin/settings">
          <AdminLayout><AdminSettings /></AdminLayout>
        </Route>
        <Route path="/admin/documentation">
          <AdminLayout><AdminDocumentation /></AdminLayout>
        </Route>
        <Route path="/admin/customers">
          <AdminLayout><AdminCustomers /></AdminLayout>
        </Route>
        <Route path="/admin/customers/:id">
          <AdminLayout><AdminCustomerDetail /></AdminLayout>
        </Route>
        <Route path="/admin/users">
          <AdminLayout><AdminUsers /></AdminLayout>
        </Route>
        <Route path="/admin/clubs">
          <AdminLayout><AdminClubs /></AdminLayout>
        </Route>
        
        {/* 404 */}
        <Route component={NotFound} />
      </Switch>
      <Toaster />
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AppContent />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
