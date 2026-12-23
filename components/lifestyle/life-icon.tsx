/** Line icons for everyday things, from Lucide (ISC licence). Named imports keep the rest out of the bundle. */
import {
  Activity, Apple, Armchair, Banana, Bean, Bell, BellRing, Bike, Book, BookOpen, Brain, Briefcase, Bus, CalendarDays, Carrot, Cherry, Citrus, Clock,
  CookingPot, Droplets, Drumstick, Dumbbell, Ear, Egg, Fish, Footprints, GlassWater, GraduationCap, Handshake, LeafyGreen, Lightbulb, MessageCircle,
  Milk, Moon, MoonStar, Music, Nut, Palette, Presentation, Repeat, Route, Salad, Shuffle, Smartphone, Soup, Sprout, Sun, Target, Timer, TreePalm,
  Users, Utensils, Volleyball, Waves, Wheat, Wind, type LucideIcon,
} from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  activity: Activity, apple: Apple, armchair: Armchair, banana: Banana, bean: Bean, bell: Bell, 'bell-ring': BellRing, bike: Bike, book: Book, 'book-open': BookOpen,
  brain: Brain, briefcase: Briefcase, bus: Bus, 'calendar-days': CalendarDays, carrot: Carrot, cherry: Cherry, citrus: Citrus, clock: Clock, 'cooking-pot': CookingPot,
  droplets: Droplets, drumstick: Drumstick, dumbbell: Dumbbell, ear: Ear, egg: Egg, fish: Fish, footprints: Footprints, 'glass-water': GlassWater,
  'graduation-cap': GraduationCap, handshake: Handshake, 'leafy-green': LeafyGreen, lightbulb: Lightbulb, 'message-circle': MessageCircle, milk: Milk, moon: Moon,
  'moon-star': MoonStar, music: Music, nut: Nut, palette: Palette, presentation: Presentation, repeat: Repeat, route: Route, salad: Salad, shuffle: Shuffle,
  smartphone: Smartphone, soup: Soup, sprout: Sprout, sun: Sun, target: Target, timer: Timer, 'tree-palm': TreePalm, users: Users, utensils: Utensils,
  volleyball: Volleyball, waves: Waves, wheat: Wheat, wind: Wind,
};
export const hasIcon = (name: string) => name in ICONS;

export function LifeIcon({ name, className = 'size-5' }: { name: string; className?: string }) {
  const Glyph = ICONS[name];
  return Glyph ? <Glyph aria-hidden strokeWidth={1.25} className={`shrink-0 ${className}`} /> : null;
}

/** An icon set in a ruled square, like a plate in a printed atlas. */
export function Plate({ name, className = 'size-12' }: { name: string; className?: string }) {
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center border border-anatomy/25 bg-ink ${className}`}>
      <LifeIcon name={name} className="size-[55%]" />
    </span>
  );
}

export const CATEGORY_ICON = { move: 'footprints', eat: 'utensils', drink: 'glass-water', sleep: 'moon', relax: 'wind', learn: 'book-open', connect: 'message-circle', focus: 'target' } as const;
