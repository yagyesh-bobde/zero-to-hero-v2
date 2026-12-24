import type { ReactNode } from 'react';
import type { Rich, Source } from '../types';
import type { AppKind } from './areas';

export type { AppKind, AreaId } from './areas';
/** How much work it is from a React Native app. */
export type Effort = 'js' | 'library' | 'native' | 'target';

/** `false` means the platform can't do it. Say in `gap` what comes closest, or that nothing does. */
export type Support =
  | {
      /** Lowest system version, like "Android 12" or "iOS 16.1". "Any version" when every phone React Native 0.89 runs on has it. */
      since: string;
      effort: Effort;
      /** The real device, when it isn't a phone: "Mac", "Apple Watch". Shown instead of Android or iOS. */
      on?: string;
      /** One short extra fact: "best from Android 16", "only some phones". */
      note?: Rich;
    }
  | false;

/**
 * A small drawing that plays in beats. `draw(0)` is the start. Things move between beats by themselves when they use `Move`.
 * `still` is the beat that explains the idea best: it is what you see when nothing plays.
 */
export type Picture = {
  beats: number;
  still: number;
  /** Time per beat. */
  ms?: number;
  /** What the drawing shows, for people who can't see it. */
  alt: string;
  draw: (beat: number) => ReactNode;
};

/** One common version of a thing, so a reader can pick the one that fits their app. */
export type Variant = {
  /** What a person sees: "Small square", "Inbox style". 40 characters at most. */
  name: string;
  /** What is different about it, and when to pick it. 140 characters at most. */
  about: Rich;
  /** When only one platform has this version. */
  only?: 'android' | 'ios';
};

export type Idea = {
  /** Used in the link `#/map/<id>` and in saved marks. Never change it later. */
  id: string;
  name: string;
  /** What it is, in one or two short sentences. */
  what: Rich;
  /** A made-up app that uses it well. */
  use: Rich;
  android: Support;
  ios: Support;
  /** Needed when a platform is `false`. */
  gap?: Rich;
  /** How to do it from React Native: names of libraries or files. */
  how: Rich;
  /** The main limit or trap, and when it annoys people. */
  trap: Rich;
  /** Where phone makers differ. Only when a source says so. */
  makers?: Rich;
  /** What we could not confirm in official docs. */
  unsure?: Rich;
  docs: Source[];
  /** Key of a full lesson, like "possible/widgets". */
  lesson?: string;
  /** Other words people search for: the official names, the API. */
  words?: string;
  /** Many developers don't know this one. */
  hidden?: boolean;
  /** One to four kinds of real apps where you see this today. */
  apps: AppKind[];
  /** Two to five common versions people pick between: sizes, styles, places. Only real ones. */
  variants?: Variant[];
  /** One to five real, popular apps that ship this today, by name: "Uber", "Duolingo". 24 characters each at most. */
  seenIn?: string[];
  /** One to four pages where the idea comes from or is shown well: a design award, a design blog, a talk, a gallery. Not the official docs (those go in `docs`). */
  refs?: Source[];
  picture: Picture;
};
