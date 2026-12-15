import Image from "next/image";
import logo from "../../../public/lspd.png";

/** Sceau du Los Santos Police Department, sur fond transparent. */
export function Logo({ size = 40 }: { size?: number }) {
  return <Image src={logo} alt="" aria-hidden width={size} height={size} priority className="shrink-0 drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]" />;
}
