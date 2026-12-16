import { PaGate } from "../PaGate";

/** Suivi rookie : ouvert à tous les Officers et plus. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <PaGate rule="officer">{children}</PaGate>;
}
