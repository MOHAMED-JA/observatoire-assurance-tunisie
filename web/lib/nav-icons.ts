import {
  Gamepad2, FileSpreadsheet, BadgeCheck, Files, Fingerprint, Coins, Milestone, Activity, ArrowLeftRight, Bell, Box, CalendarDays, Car, Clapperboard, AudioLines, ChartNoAxesGantt, Combine, BookOpen, Braces, Building2, ChartCandlestick, ChartLine, ChartPie, ChartSpline, Database, FileText,
  FlaskConical, Gauge, Globe2, HeartPulse, Hourglass, GraduationCap, History, House, Library, MapPin, MessageCircle, MonitorPlay, Network, Newspaper, Percent, Pin,
  Presentation, Quote, Scale, ScrollText, Search, ShieldCheck, SlidersHorizontal, Swords, Target, Telescope, Umbrella, type LucideIcon,
} from "lucide-react";
import type { NavKey, SpaceId } from "./nav";

/** Icônes lucide (le web n'a pas accès aux SF Symbols) : un seul jeu, trait de même épaisseur. */
export const NAV_ICONS: Record<NavKey, LucideIcon> = {
  home: House, manager: Gamepad2, myfigures: FileSpreadsheet, factcheck: BadgeCheck, detective: Fingerprint, dinar: Coins, goal: Milestone, stress: Activity, market: ChartPie, companies: Building2, compare: ArrowLeftRight, analysis: ChartLine, benchmark: Target, duel: Swords, merger: Combine, why: ChartNoAxesGantt, copilot: AudioLines, city: Building2, dashboards: Gauge, pins: Pin,
  agents: MapPin, regulation: Scale, press: Newspaper, news: Files, calendar: CalendarDays, updates: Bell, assistant: MessageCircle, builder: ChartSpline, sql: Database, simulator: SlidersHorizontal, fan: Telescope, report: FileText, video: Clapperboard, presentation: Presentation, control: MonitorPlay, story: BookOpen, time: Hourglass, graph: Network, learn: GraduationCap, vintage: History, morocco: Globe2, motor: Car, life: Umbrella, health: HeartPulse, stock: ChartCandlestick, rates: Percent,
  search: Search, api: Braces, cite: Quote, proofs: ShieldCheck, method: FlaskConical, sources: Library, legal: ScrollText,
};

/** Icône de chaque espace du menu. */
export const SPACE_ICONS: Record<SpaceId, LucideIcon> = {
  home: House, market: ChartPie, companies: Building2, compare: ArrowLeftRight, branches: Umbrella, analysis: ChartLine, forecast: Telescope,
  stock: ChartCandlestick, agents: MapPin, regulation: Scale, news: Newspaper, assistant: MessageCircle, learn: GraduationCap,
};
