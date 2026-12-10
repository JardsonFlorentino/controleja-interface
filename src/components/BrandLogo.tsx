interface BrandLogoProps {
  className?: string;
}

const BrandLogo = ({ className = "" }: BrandLogoProps) => (
  <img
    src="/controlefin-logo.svg"
    alt="ControleFin"
    className={className}
  />
);

export default BrandLogo;
