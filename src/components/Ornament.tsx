import { Sparkles } from "lucide-react";

// Separador azul elegante
export default function Ornament({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <span className="h-px w-14 bg-gradient-to-r from-transparent to-brand" />
      <Sparkles className="w-3.5 h-3.5 text-brand" />
      <span className="h-px w-14 bg-gradient-to-l from-transparent to-brand" />
    </div>
  );
}
