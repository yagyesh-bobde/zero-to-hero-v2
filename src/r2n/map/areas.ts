import {
  AppWindow, Bell, Car, Cpu, Dumbbell, Gamepad2, GraduationCap, HandCoins, Home, Landmark, LayoutGrid, Map as MapIcon, MessageCircle, Moon, Music, Newspaper,
  Plane, Rocket, ShoppingBag, Smartphone, Sparkles, Users, Utensils, Wrench, type LucideIcon, Briefcase, MonitorSmartphone,
} from 'lucide-react';
import type { Effort } from './types';

/**
 * The areas of the map, in the order you see them. To add an area: add a row here and a file `ideas/<id>.tsx` that
 * exports `ideas`. Nothing else to change.
 */
export const areas = [
  { id: 'notifications', name: 'Notifications', about: 'Much more than a title and a line of text.', icon: Bell },
  { id: 'launch', name: 'Before the app opens', about: 'The icon, and the first second after the tap.', icon: Rocket },
  { id: 'outside', name: 'Outside your app', about: 'Widgets, and other places on the phone where your app shows up.', icon: LayoutGrid },
  { id: 'inside', name: 'Inside your app', about: 'Touch, looks and motion that feel like the phone itself.', icon: Smartphone },
  { id: 'patterns', name: 'Parts most apps use', about: 'Tabs, sheets, swipes and screens you see in the big apps every day.', icon: AppWindow },
  { id: 'sensors', name: 'Sensors and hardware', about: 'The camera, the chips and the radios.', icon: Cpu },
  { id: 'media', name: 'Media and AI', about: 'Sound, video, and models that run on the phone.', icon: Sparkles },
  { id: 'background', name: 'When nobody is looking', about: 'Work that goes on while the app is closed.', icon: Moon },
  { id: 'growth', name: 'Updates and money', about: 'Reviews, payments, and getting new versions out.', icon: HandCoins },
  { id: 'screens', name: 'Other screens', about: 'Watch, TV, car, tablet and desktop.', icon: MonitorSmartphone },
] as const satisfies readonly { id: string; name: string; about: string; icon: LucideIcon }[];

export type AreaId = (typeof areas)[number]['id'];
export const findArea = (id: AreaId) => areas.find((area) => area.id === id)!;
export const areaName = (id: AreaId) => findArea(id).name;

/** From least to most work. */
export const efforts: { id: Effort; name: string; about: string }[] = [
  { id: 'js', name: 'Plain JS', about: 'React Native has it built in.' },
  { id: 'library', name: 'A library', about: 'Install one, set it up, and call it from JS.' },
  { id: 'native', name: 'Some native code', about: 'You or your agent write some Kotlin or Swift, or edit native files a lot.' },
  { id: 'target', name: 'A separate program', about: 'A second small app next to yours, in Kotlin or Swift. Apple calls it a target or an extension.' },
];
export const effortName = (id: Effort) => efforts.find((effort) => effort.id === id)!.name;

/** Kinds of real apps. Each thing on the map says which kinds use it today, so you can see if it fits yours. */
export const appKinds = [
  { id: 'shopping', name: 'Shopping', icon: ShoppingBag },
  { id: 'food', name: 'Food and delivery', icon: Utensils },
  { id: 'rides', name: 'Rides and maps', icon: MapIcon },
  { id: 'travel', name: 'Travel and tickets', icon: Plane },
  { id: 'money', name: 'Banking and money', icon: Landmark },
  { id: 'fitness', name: 'Health and fitness', icon: Dumbbell },
  { id: 'social', name: 'Social and photos', icon: Users },
  { id: 'chat', name: 'Chat and calls', icon: MessageCircle },
  { id: 'media', name: 'Music and video', icon: Music },
  { id: 'news', name: 'News and reading', icon: Newspaper },
  { id: 'work', name: 'Work and notes', icon: Briefcase },
  { id: 'learning', name: 'Learning', icon: GraduationCap },
  { id: 'home', name: 'Smart home', icon: Home },
  { id: 'games', name: 'Games', icon: Gamepad2 },
  { id: 'tools', name: 'Tools and weather', icon: Wrench },
  { id: 'cars', name: 'Cars and parking', icon: Car },
] as const satisfies readonly { id: string; name: string; icon: LucideIcon }[];

export type AppKind = (typeof appKinds)[number]['id'];
export const findAppKind = (id: AppKind) => appKinds.find((kind) => kind.id === id)!;
