import { Logo } from "@/components/shell/Logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-full place-items-center px-6 py-12">
      <div className="w-full max-w-[440px]">
        <div className="mb-8 flex items-center gap-3">
          <Logo size={40} />
          <span className="leading-tight">
            <span className="block text-[16px] font-semibold tracking-tight">
              MDT <span className="text-accent">Pixelar</span>
            </span>
            <span className="label-mono block">LSPD · BCSO</span>
          </span>
        </div>
        <div className="rounded-[var(--radius-lg)] border border-line border-t-2 border-t-accent bg-panel p-7">{children}</div>
      </div>
    </div>
  );
}
