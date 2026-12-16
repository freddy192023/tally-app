import {
  ArrowDownLeft,
  Car,
  HeartPulse,
  Home,
  MoreHorizontal,
  PiggyBank,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Utensils,
  Wallet,
} from 'lucide-react';
import type { ReactNode } from 'react';

interface CategoryVisual {
  icon: ReactNode;
  bgClass: string;
  textClass: string;
  barColor: string;
}

export function getCategoryVisual(categoria: string): CategoryVisual {
  switch (categoria) {
    case 'Comida':
      return {
        icon: <Utensils className="h-4 w-4" />,
        bgClass: 'bg-orange-500/15',
        textClass: 'text-orange-400',
        barColor: 'bg-orange-500',
      };
    case 'Supermercado':
      return {
        icon: <ShoppingCart className="h-4 w-4" />,
        bgClass: 'bg-amber-500/15',
        textClass: 'text-amber-400',
        barColor: 'bg-amber-500',
      };
    case 'Transporte':
      return {
        icon: <Car className="h-4 w-4" />,
        bgClass: 'bg-sky-500/15',
        textClass: 'text-sky-400',
        barColor: 'bg-sky-500',
      };
    case 'Casa/Servicios':
      return {
        icon: <Home className="h-4 w-4" />,
        bgClass: 'bg-indigo-500/15',
        textClass: 'text-indigo-400',
        barColor: 'bg-indigo-500',
      };
    case 'Ocio':
      return {
        icon: <Sparkles className="h-4 w-4" />,
        bgClass: 'bg-fuchsia-500/15',
        textClass: 'text-fuchsia-400',
        barColor: 'bg-fuchsia-500',
      };
    case 'Salud':
      return {
        icon: <HeartPulse className="h-4 w-4" />,
        bgClass: 'bg-rose-500/15',
        textClass: 'text-rose-400',
        barColor: 'bg-rose-500',
      };
    case 'Compras':
      return {
        icon: <ShoppingBag className="h-4 w-4" />,
        bgClass: 'bg-violet-500/15',
        textClass: 'text-violet-400',
        barColor: 'bg-violet-500',
      };
    case 'Alcancía':
    case 'Fondo Emergencia':
    case 'Meta':
    case 'Inversión':
      return {
        icon: <PiggyBank className="h-4 w-4" />,
        bgClass: 'bg-emerald-500/15',
        textClass: 'text-emerald-400',
        barColor: 'bg-emerald-500',
      };
    case 'Sueldo':
    case 'Freelance':
    case 'Transferencia':
    case 'Venta':
    case 'Reembolso':
      return {
        icon: <ArrowDownLeft className="h-4 w-4" />,
        bgClass: 'bg-emerald-500/15',
        textClass: 'text-emerald-400',
        barColor: 'bg-emerald-500',
      };
    default:
      return {
        icon: categoria === 'Otros' ? <MoreHorizontal className="h-4 w-4" /> : <Wallet className="h-4 w-4" />,
        bgClass: 'bg-zinc-500/15',
        textClass: 'text-zinc-400',
        barColor: 'bg-zinc-400',
      };
  }
}
