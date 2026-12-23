import { hrefTo, mapHref } from './route';

export type Related = { title: string; href: string };
const lesson = (key: string, title: string): Related => ({ title, href: hrefTo(key) });
const onMap = (id: string, title: string): Related => ({ title, href: mapHref(id) });

/** "Go further" links in the recap of a lesson. A test checks that every link leads somewhere. */
export const related: Record<string, Related[]> = {
  'android/notifications': [
    lesson('possible/custom-notifications', 'Lesson: custom notifications'),
    lesson('possible/conversations', 'Lesson: faces, replies and buttons'),
  ],
  'ios/push': [
    lesson('possible/custom-notifications', 'Lesson: custom notifications'),
    lesson('possible/live-activities', 'Lesson: Live Activities'),
  ],
  'rn/startup': [lesson('possible/dynamic-splash', 'Lesson: a splash screen that moves')],
  'rn/animation': [lesson('possible/shaders', 'Lesson: drawing with the graphics chip')],
};
