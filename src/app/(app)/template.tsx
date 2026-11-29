/** Remonta a cada navegação: a página entra com um fade curto, uma vez só. */
export default function AppTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
