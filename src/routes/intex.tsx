import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router";
import { AuthProvider } from "../context/AuthContext";
import PrivateRoutes from "./PrivateRoutes";
import AppLayout from "../layout/AppLayout";
import { PrivacyProvider } from "../context/PrivacyContext";
import { ToastContainer, type ToastContainerProps } from "react-toastify";

const Home = lazy(() => import("../pages/Home"));
const Login = lazy(() => import("../pages/Login"));
const Dashboard = lazy(() => import("../pages/Dashboard"));
const Transactions = lazy(() => import("../pages/Transactions"));
const TransactionsForm = lazy(() => import("../pages/TransactionsForm"));
const CreditCards = lazy(() => import("../pages/CreditCards"));
const Payables = lazy(() => import("../pages/Payables"));
const BankAccounts = lazy(() => import("../pages/BankAccounts"));

const AppRoutes = () => {

  const toastConfig: ToastContainerProps = {
    position: "top-right",
    autoClose: 3000,
    hideProgressBar: false,
    newestOnTop: true,
    closeOnClick: true,    
    pauseOnFocusLoss: true,
    draggable: true,
    pauseOnHover: true,
    theme: "light",
  };

  return (
    <BrowserRouter>
      <PrivacyProvider>
        <AuthProvider>
          <Suspense
            fallback={
              <div
                className="flex min-h-screen items-center justify-center bg-gray-950 text-gray-300"
                role="status"
                aria-live="polite"
              >
                Carregando página...
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />

              <Route element={<PrivateRoutes />}>
                <Route element={<AppLayout />}>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/transacoes" element={<Transactions />} />
                  <Route path="/transacoes/nova" element={<TransactionsForm />} />
                  <Route path="/contas-a-pagar" element={<Payables />} />
                  <Route path="/cartoes" element={<CreditCards />} />
                  <Route path="/contas" element={<BankAccounts />} />
                  <Route
                    path="/transacoes/editar/:id"
                    element={<TransactionsForm />}
                  />
                </Route>
              </Route>

              <Route path="*" element={<h2>Page Not Found</h2>} />
            </Routes>
          </Suspense>
          <ToastContainer {...toastConfig} />
        </AuthProvider>
      </PrivacyProvider>
    </BrowserRouter>
  );
};

export default AppRoutes;