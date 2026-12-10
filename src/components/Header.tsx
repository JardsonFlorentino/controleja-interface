import { Eye, EyeOff, LogIn, LogOut } from "lucide-react";
import { Link, useLocation } from "react-router";
import { useAuth } from "../context/useAuth";
import { usePrivacy } from "../context/usePrivacy";
import BrandLogo from "./BrandLogo";

interface NavLink {
  name: string;
  path: string;
}

const Header = () => {
  const { authState, signOut } = useAuth();
  const { hideValues, toggleHideValues } = usePrivacy();
  const { pathname } = useLocation();

  const isAuthenticated: boolean = !!authState.user;

  const navLink: NavLink[] = [
    { name: "Dashboard", path: "/dashboard" },
    { name: "Transações", path: "/transacoes" },
    { name: "Contas a Pagar", path: "/contas-a-pagar" },
    { name: "Cartões", path: "/cartoes" },
    { name: "Contas", path: "/contas" },
  ];

  const handleSignOut = (): void => {
    signOut();
  };

  const renderAvatar = () => {
    if (!authState.user) return null;

    if (authState.user.photoURL) {
      return (
        <img
          src={authState.user.photoURL}
          alt={`Foto de perfil de ${authState.user.displayName ?? "usuário"}`}
          className="w-8 h-8 rounded-full border border-gray-700"
        />
      );
    }

    return (
      <div className="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center text-white font-medium">
        {authState.user.displayName?.charAt(0).toUpperCase()}
      </div>
    );
  };

  return (
    <header className="bg-gray-900 border-b border-gray-700">
      <div className="container-app">
        {/* DESKTOP: tudo em uma linha só */}
        <div className="hidden xl:flex items-center justify-between py-4">
          {/* LOGO */}
          <Link
            to={isAuthenticated ? "/dashboard" : "/"}
            className="flex items-center"
          >
            <BrandLogo className="h-9 w-auto" />
          </Link>

          {/* NAV Desktop (meio) */}
          {isAuthenticated && (
            <nav className="flex space-x-3">
              {navLink.map((link) => (
                <Link
                  key={link.path}
                  to={link.path}
                  className={
                    pathname === link.path || pathname.startsWith(`${link.path}/`)
                      ? "text-primary-500 bg-primary-500/10 rounded-md h-10 px-3 py-2"
                      : "text-gray-400 h-10 px-3 py-2 hover:text-primary-500 hover:bg-primary-500/5 rounded-md"
                  }
                >
                  {link.name}
                </Link>
              ))}
            </nav>
          )}

          {/* USUÁRIO Desktop (direita) */}
          <div className="flex items-center space-x-4">
            {isAuthenticated ? (
              <div className="flex items-center space-x-4">
                {renderAvatar()}
                <span className="text-sm font-medium">
                  {authState.user?.displayName}
                </span>
                <button
                  type="button"
                  aria-label={hideValues ? "Mostrar valores" : "Ocultar valores"}
                  title={hideValues ? "Mostrar valores" : "Ocultar valores"}
                  aria-pressed={hideValues}
                  onClick={toggleHideValues}
                  className="rounded-full p-2 text-gray-300 transition-colors hover:bg-gray-800 hover:text-primary-400"
                >
                  {hideValues ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
                <button
                  type="button"
                  aria-label="Sair"
                  onClick={handleSignOut}
                  className="hover:text-red-300 hover:bg-red-500 p-2 rounded-full transition-colors cursor-pointer"
                >
                  <LogOut className="text-gray-200" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                aria-label="Entrar"
                className="rounded-full p-2 text-primary-400 transition-colors hover:bg-primary-500/10 hover:text-primary-300"
              >
                <LogIn size={20} />
              </Link>
            )}
          </div>
        </div>

        {/* MOBILE: duas linhas */}
        <div className="xl:hidden py-3 space-y-3">
          {/* Linha 1: logo + avatar/sair */}
          <div className="flex items-center justify-between gap-3">
            <Link
              to={isAuthenticated ? "/dashboard" : "/"}
              className="flex items-center"
            >
              <BrandLogo className="h-8 w-auto" />
            </Link>

            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                {renderAvatar()}
                <button
                  type="button"
                  aria-label={hideValues ? "Mostrar valores" : "Ocultar valores"}
                  title={hideValues ? "Mostrar valores" : "Ocultar valores"}
                  aria-pressed={hideValues}
                  onClick={toggleHideValues}
                  className="rounded-full p-1.5 text-gray-300 hover:bg-gray-800 hover:text-primary-400"
                >
                  {hideValues ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="p-1.5 rounded-full hover:bg-red-500/10 text-red-400"
                  aria-label="Sair"
                >
                  <LogOut size={18} />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                aria-label="Entrar"
                className="rounded-full p-1.5 text-primary-400 transition-colors hover:bg-primary-500/10 hover:text-primary-300"
              >
                <LogIn size={20} />
              </Link>
            )}
          </div>

          {/* Linha 2: abas largas */}
          {isAuthenticated && (
            <nav className="grid w-full grid-cols-2 gap-2 text-sm">
              {navLink.map((link) => {
                const active =
                  pathname === link.path || pathname.startsWith(`${link.path}/`);
                return (
                  <Link
                    key={link.path}
                    to={link.path}
                    className={
                      active
                        ? "text-center text-primary-500 bg-primary-500/10 rounded-md px-3 py-2"
                        : "text-center text-gray-300 px-3 py-2 hover:text-primary-500 hover:bg-primary-500/5 rounded-md"
                    }
                  >
                    {link.name}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
