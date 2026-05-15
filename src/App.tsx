import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { PinProvider } from "@/contexts/PinContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import SecurityOverlay from "@/components/SecurityOverlay";
import MaintenanceGate from "@/components/MaintenanceGate";
import BlockGate from "@/components/BlockGate";
import AppLockGate from "@/components/AppLockGate";
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import CreateVault from "./pages/CreateVault";
import CreateMessage from "./pages/CreateMessage";
import ViewVault from "./pages/ViewVault";
import ViewMessage from "./pages/ViewMessage";
import MyVaults from "./pages/MyVaults";
import MyMessages from "./pages/MyMessages";
import Admin from "./pages/Admin";
import Pricing from "./pages/Pricing";
import Billing from "./pages/Billing";
import CustomPlanOrder from "./pages/CustomPlanOrder";
import BuyPlan from "./pages/BuyPlan";
import CryptoPayment from "./pages/CryptoPayment";
import BankPayment from "./pages/BankPayment";
import Tutorials from "./pages/Tutorials";
import TutorialPlayer from "./pages/TutorialPlayer";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import Refunds from "./pages/Refunds"; // Naya page import kiya
import About from "./pages/About";
import Contact from "./pages/Contact";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner position="top-center" duration={4500} richColors closeButton />
      <SecurityOverlay />
      <BrowserRouter>
        <AuthProvider>
          <PinProvider>
          <MaintenanceGate>
          <BlockGate>
          <AppLockGate>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/pricing" element={<Pricing />} />
            <Route path="/billing" element={<ProtectedRoute><Billing /></ProtectedRoute>} />
            <Route path="/custom-plan" element={<ProtectedRoute><CustomPlanOrder /></ProtectedRoute>} />
            <Route path="/buy-plan" element={<ProtectedRoute><BuyPlan /></ProtectedRoute>} />
            <Route path="/crypto-payment" element={<ProtectedRoute><CryptoPayment /></ProtectedRoute>} />
            <Route path="/bank-payment" element={<ProtectedRoute><BankPayment /></ProtectedRoute>} />
            <Route path="/tutorials" element={<ProtectedRoute><Tutorials /></ProtectedRoute>} />
            <Route path="/tutorials/:id" element={<ProtectedRoute><TutorialPlayer /></ProtectedRoute>} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="/refunds" element={<Refunds />} /> {/* Naya route add kiya */}
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/v/:vaultId" element={<ViewVault />} />
            <Route path="/m/:messageId" element={<ViewMessage />} />
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/create-vault" element={<ProtectedRoute><CreateVault /></ProtectedRoute>} />
            <Route path="/create-message" element={<ProtectedRoute><CreateMessage /></ProtectedRoute>} />
            <Route path="/my-vaults" element={<ProtectedRoute><MyVaults /></ProtectedRoute>} />
            <Route path="/my-messages" element={<ProtectedRoute><MyMessages /></ProtectedRoute>} />
            <Route path="/sxt-tahir" element={<ProtectedRoute adminOnly><Admin /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </AppLockGate>
          </BlockGate>
          </MaintenanceGate>
          </PinProvider>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
