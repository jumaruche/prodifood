import { NavInferior } from "@/components/NavInferior";

export default function LayoutConsumidor({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col bg-white lg:max-w-2xl lg:shadow-sm">
      <div className="flex flex-1 flex-col">{children}</div>
      <NavInferior />
    </div>
  );
}
