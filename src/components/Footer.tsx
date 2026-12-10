

import BrandLogo from "./BrandLogo";

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-800 border-t border-gray-700 py-4">
      <div className="container-app">
        <div className="flex flex-col items-center gap-2">
          <BrandLogo className="h-7 w-auto" />
          <p className="text-sm text-gray-400 text-center">
            {currentYear} - Desenvolvido por <strong>Jardson Florentino</strong> com{" "}
            <strong>TypeScript</strong> & <strong>React</strong>
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;