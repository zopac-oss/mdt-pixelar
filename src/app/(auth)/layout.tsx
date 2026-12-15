export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-full place-items-center px-6 py-12">
      <div className="w-full max-w-[440px]">
        <div className="mb-8 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-accent text-[15px] font-bold tracking-tight text-white">
            PX
          </span>
          <span className="leading-tight">
            <span className="block text-[16px] font-semibold">MDT Pixelar</span>
            <span className="block text-[13px] text-text-3">LSPD · BCSO</span>
          </span>
        </div>
        <div className="rounded-[var(--radius-lg)] border border-line bg-panel p-7">{children}</div>
      </div>
    </div>
  );
}
