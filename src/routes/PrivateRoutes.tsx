import { Navigate, Outlet } from "react-router";
import { useAuth } from "../context/useAuth";

const PrivateRoutes = () => {
    const { authState } = useAuth();

    if (authState.loading) {
        return (
            <div className="flex min-h-screen items-center justify-center text-gray-400" role="status">
                Verificando autenticação...
            </div>
        );
    }
    
    if (!authState.user) {
        return <Navigate to="/login" replace />;
    }
    
    return <Outlet />
}



export default PrivateRoutes