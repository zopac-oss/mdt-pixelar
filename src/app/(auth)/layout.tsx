import { Logo } from "@/components/shell/Logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-full place-items-center px-6 py-12">
      <div className="w-full max-w-[440px]">
        <div className="mb-8 flex items-center gap-3">
          <Logo size={56} />
          <span className="leading-tight">
            <span className="block text-[18px] font-bold tracking-[0.18em]">LSPD</span>
            <span className="block text-[11px] font-medium tracking-[0.2em] text-text-3">MOBILE DATA TERMINAL</span>
          </span>
        </div>
        <div className="card p-7">{children}</div>
      </div>
    </div>
  );
}
