import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Dashboard from "./pages/Dashboard";
import NotFound from "./pages/NotFound.tsx";
import AuditLogsPage from "./pages/admin/audit-logs"; // AUDIT LOG ADDITION
import MyKeyPage from "./pages/MyKey"; // KEY AUTH ADDITION

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/my-key" element={<MyKeyPage />} /> {/* KEY AUTH ADDITION */}
          <Route path="/admin/audit-logs" element={<AuditLogsPage />} /> {/* AUDIT LOG ADDITION */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
