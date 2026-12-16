/* Recréé à chaque changement de page : le contenu entre en fondu (voir .page-enter dans globals.css). */
export default function PoliceTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
