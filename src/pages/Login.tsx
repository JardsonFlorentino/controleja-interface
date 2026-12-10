
import { useEffect } from "react";
import GoogleLoginButton from "../components/GoogleLoginButton";
import { useAuth } from "../context/useAuth";
import { useNavigate } from "react-router-dom";
import BrandLogo from "../components/BrandLogo";


const Login = () => {

    const {signWithGoogle, authState} = useAuth();
    const navigate = useNavigate();
    const handleLogin = async () => {
        try {
            await signWithGoogle();
        } catch (error) {
            console.error("Erro ao fazer login:", error); 
        }
    }


    useEffect(() => {
        if (authState.user && !authState.loading) {
            navigate("/dashboard");
        }
    }, [ authState.user, authState.loading, navigate]);


    return(
   <div className="min-h-screen flex items-center justify-center bg-gray-200 py-12 px-4 sm:px-6 lg-px-8 ">
    <div className="max-w-md w-full space-y-8">
        <header>
            <BrandLogo className="mx-auto h-12 w-auto" />
            <p className="mt-2 text-center text-sm text-gray-600">Gerencie suas finanças de forma simples e eficiente</p>
        </header>
        <main className="mt-8 bg-white p-8 px-4 shadow-md rounded-lg sm:px-10 space-y-6">
            <section className="mt-6">
                <h2 className="text-lg font-medium text-gray-900">Faça login para continuar</h2>
                <p className="mt-1 text-sm text-gray-600">Acesse sua conta para começar a gerenciar suas finanças</p>
            </section>

            <GoogleLoginButton onClick={handleLogin} isLoading={authState.loading} />

            {authState.error && (
                <div className="bg-red-50 text-center text-red-700 mt-4">
                    <p>{authState.error}</p>                 
                    
                </div>
            )}

            <footer className="mt-6">
                <p className="mt-1 text-sm text-gray-600 text-center">Ao fazer login, você concorda com nossos termos de uso e política de privacidade.</p>
            </footer>
        </main>
    </div>  
   </div>
)
};


export default Login;