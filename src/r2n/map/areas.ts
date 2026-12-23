import type { AreaId, Effort } from './types';

export const areas: { id: AreaId; name: string; about: string }[] = [
  { id: 'notifications', name: 'Notifications', about: 'Much more than a title and a line of text.' },
  { id: 'launch', name: 'Before the app opens', about: 'The icon, and the first second after the tap.' },
  { id: 'outside', name: 'Outside your app', about: 'Your app shows up in other places on the phone.' },
  { id: 'inside', name: 'Inside your app', about: 'Touch, looks and motion that feel like the phone itself.' },
  { id: 'sensors', name: 'Sensors and hardware', about: 'The camera, the chips and the radios.' },
  { id: 'media', name: 'Media and AI', about: 'Sound, video, and models that run on the phone.' },
  { id: 'background', name: 'When nobody is looking', about: 'Work that goes on while the app is closed.' },
  { id: 'growth', name: 'Updates and money', about: 'Reviews, payments, and getting new versions out.' },
  { id: 'screens', name: 'Other screens', about: 'Watch, TV, car, tablet and desktop.' },
];
export const areaName = (id: AreaId) => areas.find((area) => area.id === id)!.name;

/** From least to most work. */
export const efforts: { id: Effort; name: string; about: string }[] = [
  { id: 'js', name: 'Plain JS', about: 'React Native has it built in.' },
  { id: 'library', name: 'A library', about: 'Install one, set it up, and call it from JS.' },
  { id: 'native', name: 'Some native code', about: 'You or your agent write some Kotlin or Swift, or edit native files a lot.' },
  { id: 'target', name: 'A separate program', about: 'A second small app next to yours, in Kotlin or Swift. Apple calls it a target or an extension.' },
];
export const effortName = (id: Effort) => efforts.find((effort) => effort.id === id)!.name;
