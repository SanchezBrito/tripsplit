import {
  CalendarRange,
  Compass,
  Crown,
  Earth,
  Luggage,
  Medal,
  Orbit,
  PiggyBank,
  Plane,
  PlaneTakeoff,
  Stamp,
  Trophy,
  Users,
  type LucideIcon,
} from 'lucide-react-native';

import type { AchievementId, LevelId } from './passport';

export const ACHIEVEMENT_ICONS: Record<AchievementId, LucideIcon> = {
  firstTrip: PlaneTakeoff,
  countries5: Stamp,
  countries10: Stamp,
  countries25: Medal,
  countries50: Trophy,
  continents3: Earth,
  continents6: Earth,
  trips10: Luggage,
  southernHemisphere: Compass,
  farAway: Plane,
  worldTour: Orbit,
  longTrip: CalendarRange,
  bigGroup: Users,
  onBudget: PiggyBank,
};

export const LEVEL_ICONS: Record<LevelId, LucideIcon> = {
  newcomer: Compass,
  tourist: PlaneTakeoff,
  backpacker: Luggage,
  globetrotter: Earth,
  explorer: Medal,
  legend: Crown,
};
