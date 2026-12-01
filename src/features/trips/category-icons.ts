import {
  BedDouble,
  Ellipsis,
  Plane,
  ShoppingBag,
  Ticket,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react-native';

import type { BudgetCategory } from './types';

export const CATEGORY_ICONS: Record<BudgetCategory, LucideIcon> = {
  lodging: BedDouble,
  transport: Plane,
  food: UtensilsCrossed,
  activities: Ticket,
  shopping: ShoppingBag,
  other: Ellipsis,
};
