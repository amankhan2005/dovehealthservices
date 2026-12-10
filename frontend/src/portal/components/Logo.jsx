import logo from "../assets/dove-health-logo.svg";
import logoReversed from "../assets/dove-health-logo-reversed.svg";

export default function Logo({ reversed, className = "h-9 w-auto" }) {
  return <img src={reversed ? logoReversed : logo} alt="Dove Health" className={className} width="212" height="100" />;
}
