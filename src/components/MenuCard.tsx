import { motion } from "motion/react";
import { Plus } from "lucide-react";
import type { MenuItem } from "../types";
import { formatKz } from "../utils/format";
import DishPhoto from "./DishPhoto";

export default function MenuCard({ item, onOpen }: { item: MenuItem; onOpen: (i: MenuItem) => void; key?: string }) {
  return (
    <motion.article
      id={`menu-item-card-${item.id}`}
      onClick={() => onOpen(item)}
      whileHover={{ y: -6 }}
      className="group relative flex flex-col card-premium hover:border-brand/40 rounded-3xl overflow-hidden cursor-pointer transition-[border-color,box-shadow] duration-500 hover:shadow-[0_34px_70px_-30px_rgba(43,114,181,0.55)]"
    >
      <div className="relative">
        <DishPhoto item={item} className="h-52" fade showLabel />
        {item.tags.length > 0 && (
          <div className="absolute top-4 left-4 flex gap-1.5 flex-wrap">
            {item.tags.map(tag => (
              <span key={tag} className="bg-white/90 backdrop-blur text-brand-deep border border-brand/20 font-extrabold text-[9px] uppercase tracking-widest px-3 py-1 rounded-full shadow-sm">{tag}</span>
            ))}
          </div>
        )}
      </div>

      <div className="px-6 pb-6 pt-2 flex flex-col flex-1">
        <h3 className="text-xl font-serif leading-snug text-ink group-hover:text-brand-deep transition-colors">{item.name}</h3>
        <span className="block h-px w-10 bg-gradient-to-r from-brand to-brand-light my-3 group-hover:w-24 transition-all duration-500" />
        <p className="text-sm text-ink/60 font-light leading-relaxed line-clamp-4 flex-1">{item.description}</p>

        <div className="mt-6 flex items-center justify-between">
          <span className="text-xl font-serif font-semibold text-brand-deep whitespace-nowrap">Kz {formatKz(item.price)}</span>
          <button
            onClick={(e) => { e.stopPropagation(); onOpen(item); }}
            aria-label={`Pedir ${item.name}`}
            className="w-11 h-11 rounded-full border border-brand/30 bg-brand-soft text-brand-deep group-hover:bg-brand group-hover:text-white group-hover:border-brand group-hover:shadow-[0_12px_24px_-10px_rgba(43,114,181,0.7)] flex items-center justify-center transition-all duration-300"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>
    </motion.article>
  );
}
