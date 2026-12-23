import * as React from 'react';
import * as RNWeb from 'react-native';
import { start } from './runtime';

type Listener = (value: unknown) => void;
type Insets = { top: number; bottom: number; left: number; right: number };
const NO_KEYBOARD = 0;

/**
 * React Native for Web draws the components. The parts a browser does not have (app state, the
 * Android back button, deep links, storage, network state) are small stand-ins that a lesson can drive
 * through the global `phone`.
 */
start(({ act }) => {
  const h = React.createElement;
  const state = {
    os: 'ios' as 'ios' | 'android',
    app: 'active',
    online: true,
    insets: { top: 47, bottom: 34, left: 0, right: 0 } as Insets,
    url: null as string | null,
    keyboard: NO_KEYBOARD,
    permission: 'granted',
    storage: new Map<string, string>(),
    opened: [] as string[],
    alerts: [] as { title: string; message?: string; buttons?: { text?: string; onPress?: () => void }[] }[],
  };
  let listeners: Record<string, Set<Listener>> = {};
  let backHandlers: (() => boolean | null | undefined)[] = [];

  const on = (name: string, fn: Listener) => {
    (listeners[name] ??= new Set()).add(fn);
    return { remove: () => void listeners[name]?.delete(fn) };
  };
  const fire = (name: string, value: unknown) => act(() => [...(listeners[name] ?? [])].forEach((fn) => fn(value)));

  const phone = {
    setAppState(next: string) {
      state.app = next;
      fire('app:change', next);
    },
    /** Presses the Android back button. True means your app handled it. */
    back(): boolean {
      let handled = false;
      act(() => {
        for (const handler of [...backHandlers].reverse()) {
          if (handler()) {
            handled = true;
            break;
          }
        }
      });
      return handled;
    },
    openUrl(url: string) {
      state.url = url;
      fire('url:url', { url });
    },
    setInitialUrl(url: string | null) {
      state.url = url;
    },
    setOnline(online: boolean) {
      state.online = online;
      fire('net', netState());
    },
    setOS(os: 'ios' | 'android') {
      state.os = os;
    },
    setInsets(insets: Partial<Insets>) {
      state.insets = { ...state.insets, ...insets };
      fire('insets', state.insets);
    },
    showKeyboard(height = 300) {
      state.keyboard = height;
      fire('keyboard:keyboardDidShow', { endCoordinates: { height } });
      fire('keyboard:keyboardWillShow', { endCoordinates: { height } });
    },
    hideKeyboard() {
      state.keyboard = NO_KEYBOARD;
      fire('keyboard:keyboardDidHide', { endCoordinates: { height: 0 } });
      fire('keyboard:keyboardWillHide', { endCoordinates: { height: 0 } });
    },
    setPermission(answer: 'granted' | 'denied' | 'never_ask_again') {
      state.permission = answer;
    },
    listenerCount: () => backHandlers.length + Object.values(listeners).reduce((sum, set) => sum + set.size, 0),
    storage: state.storage,
    opened: () => state.opened,
    alerts: () => state.alerts.map(({ title, message, buttons }) => ({ title, message, buttons: buttons?.map((b) => b.text) })),
    tapAlert(label: string) {
      const button = state.alerts.at(-1)?.buttons?.find((b) => b.text === label);
      act(() => button?.onPress?.());
    },
  };

  const netState = () => ({ isConnected: state.online, isInternetReachable: state.online, type: state.online ? 'wifi' : 'none' });

  const AppState = {
    get currentState() {
      return state.app;
    },
    addEventListener: (name: string, fn: Listener) => on(`app:${name}`, fn),
  };
  const Platform = {
    get OS() {
      return state.os;
    },
    get Version() {
      return state.os === 'ios' ? '27.3' : 37;
    },
    select: (options: Record<string, unknown>) => options[state.os] ?? options.native ?? options.default,
  };
  const BackHandler = {
    addEventListener: (_name: string, fn: () => boolean | null | undefined) => {
      backHandlers.push(fn);
      return { remove: () => void (backHandlers = backHandlers.filter((other) => other !== fn)) };
    },
    exitApp: () => undefined,
  };
  const Linking = {
    getInitialURL: async () => state.url,
    addEventListener: (name: string, fn: Listener) => on(`url:${name}`, fn),
    canOpenURL: async () => true,
    openURL: async (url: string) => {
      state.opened.push(url);
    },
    openSettings: async () => {
      state.opened.push('settings');
    },
  };
  const Keyboard = {
    addListener: (name: string, fn: Listener) => on(`keyboard:${name}`, fn),
    dismiss: () => {
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      phone.hideKeyboard();
    },
    isVisible: () => state.keyboard > 0,
  };
  const Alert = {
    alert: (title: string, message?: string, buttons?: { text?: string; onPress?: () => void }[]) => {
      state.alerts.push({ title, message, buttons });
    },
  };
  const PermissionsAndroid = {
    PERMISSIONS: {
      CAMERA: 'android.permission.CAMERA',
      POST_NOTIFICATIONS: 'android.permission.POST_NOTIFICATIONS',
      ACCESS_FINE_LOCATION: 'android.permission.ACCESS_FINE_LOCATION',
      ACCESS_COARSE_LOCATION: 'android.permission.ACCESS_COARSE_LOCATION',
      RECORD_AUDIO: 'android.permission.RECORD_AUDIO',
    },
    RESULTS: { GRANTED: 'granted', DENIED: 'denied', NEVER_ASK_AGAIN: 'never_ask_again' },
    check: async () => state.permission === 'granted',
    request: async () => state.permission,
  };

  const useListener = <T>(name: string, read: () => T) => {
    const [value, setValue] = React.useState(read);
    React.useEffect(() => {
      const sub = on(name, () => setValue(read()));
      return () => sub.remove();
    }, [name]);
    return value;
  };

  const ReactNative = {
    ...(RNWeb as Record<string, unknown>),
    AppState,
    Platform,
    BackHandler,
    Linking,
    Keyboard,
    Alert,
    PermissionsAndroid,
    useAppState: () => useListener('app:change', () => state.app),
    useAnimatedValue: (initial: number) => {
      const Value = (RNWeb as unknown as { Animated: { Value: new (n: number) => unknown } }).Animated.Value;
      return React.useState(() => new Value(initial))[0];
    },
  };

  const useSafeAreaInsets = () => useListener('insets', () => state.insets);
  const EDGES = ['top', 'right', 'bottom', 'left'] as const;
  const SafeArea = {
    SafeAreaProvider: ({ children }: { children?: React.ReactNode }) =>
      h(RNWeb.View, { style: { flex: 1 } }, children),
    SafeAreaView: ({ edges = [...EDGES], style, ...rest }: { edges?: string[]; style?: object } & Record<string, unknown>) => {
      const insets = useSafeAreaInsets();
      const pad = Object.fromEntries(
        EDGES.filter((edge) => edges.includes(edge)).map((edge) => [`padding${edge[0].toUpperCase()}${edge.slice(1)}`, insets[edge]]),
      );
      return h(RNWeb.View, { ...rest, style: [style, pad] as unknown as object });
    },
    useSafeAreaInsets,
  };

  const AsyncStorage = {
    getItem: async (key: string) => state.storage.get(key) ?? null,
    setItem: async (key: string, value: string) => {
      if (typeof value !== 'string') throw new Error('AsyncStorage can only save text. Use JSON.stringify first.');
      state.storage.set(key, value);
    },
    removeItem: async (key: string) => void state.storage.delete(key),
    clear: async () => state.storage.clear(),
    getAllKeys: async () => [...state.storage.keys()],
  };
  const NetInfo = {
    addEventListener: (fn: Listener) => {
      const sub = on('net', fn);
      fn(netState());
      return () => sub.remove();
    },
    fetch: async () => netState(),
  };

  return {
    modules: {
      react: React,
      'react-native': { __esModule: true, ...ReactNative, ...Object.fromEntries([['Platform', Platform], ['AppState', AppState]]) },
      'react-native-safe-area-context': { __esModule: true, ...SafeArea },
      '@react-native-async-storage/async-storage': { __esModule: true, default: AsyncStorage },
      '@react-native-community/netinfo': { __esModule: true, default: NetInfo, useNetInfo: () => useListener('net', netState) },
    },
    globals: { phone },
    reset: () => {
      listeners = {};
      backHandlers = [];
      state.os = 'ios';
      state.app = 'active';
      state.online = true;
      state.insets = { top: 47, bottom: 34, left: 0, right: 0 };
      state.url = null;
      state.keyboard = NO_KEYBOARD;
      state.permission = 'granted';
      state.storage.clear();
      state.opened = [];
      state.alerts = [];
    },
  };
});
