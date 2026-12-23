const REACT_NAMES = /^(use|use(State|Effect|Ref|Memo|Callback|Reducer|Context|LayoutEffect|EffectEvent|Transition|DeferredValue|Id|Optimistic|ActionState|SyncExternalStore|InsertionEffect|ImperativeHandle|DebugValue)|memo|createContext|Suspense|StrictMode|lazy|startTransition|Component|Fragment|createRef)$/;
const RN_NAMES =
  /^(View|Text|Image|ScrollView|FlatList|SectionList|Pressable|TextInput|StyleSheet|Modal|Switch|ActivityIndicator|KeyboardAvoidingView|Platform|Animated|AppState|BackHandler|Linking|Keyboard|Alert|Dimensions|PermissionsAndroid|useAppState|useAnimatedValue|useWindowDimensions)$/;

/** Turns an engine error into one or two plain sentences. */
export function friendly(raw: string): string {
  const message = raw.replace(/^(Uncaught )?(\w*Error: )?/, '');
  let m: RegExpExecArray | null;
  if (/R2N_LOOP/.test(message)) return 'Your code ran for a whole second without stopping. Look for a loop, or an update, that never ends.';
  if (/R2N_TIMEOUT/.test(message)) return 'Your code stopped answering, so we restarted the preview. Look for a loop that never ends.';
  if ((m = /R2N_MISSING (\S+)/.exec(message))) return `We can't find ${m[1]}. Keep that name, so the checks can find it.`;
  if ((m = /R2N_NOTFOUND (.+)/.exec(message))) {
    if (/^[a-z][a-z0-9]*$/.test(m[1])) return `We looked for a <${m[1]}> on the screen, but there is none.`;
    if (/^css:|^[#.[]/.test(m[1])) return "Something this check needs isn't on the screen.";
    return `We looked for “${m[1]}” on the screen, but it isn't there.`;
  }
  if ((m = /R2N_MODULE (\S+)/.exec(message))) return `You can't import from '${m[1]}' in this exercise.`;
  if ((m = /^(\S+) is not defined/.exec(message))) {
    if (REACT_NAMES.test(m[1])) return `You use ${m[1]}, but you didn't import it. Add it to the import line from 'react'.`;
    if (RN_NAMES.test(m[1])) return `You use ${m[1]}, but you didn't import it. Add it to the import line from 'react-native'.`;
    return `The code uses “${m[1]}”, but nothing has that name. Check the spelling and capital letters.`;
  }
  if (/error during concurrent rendering/.test(message)) return 'Something changes state while React is drawing. Look for a call like onClick={save()}. It should be onClick={save} or onClick={() => save()}.';
  if (/Too many re-renders/.test(message)) {
    return 'React stopped your code: it sets state while it draws, so it draws again forever. Put the set call inside a tap handler or an effect.';
  }
  if (/Maximum update depth/.test(message)) {
    return 'React stopped your code: an effect sets state, which runs the effect again, forever. Check the list of dependencies.';
  }
  if ((m = /Cannot read properties of (undefined|null) \(reading '(.+?)'\)/.exec(message))) {
    return `Something is ${m[1]}, and the code asks it for “.${m[2]}”. Check that the value exists first.`;
  }
  if ((m = /^(.+?) is not a function/.exec(message))) return `“${m[1]}” isn't a function here, but the code tries to call it.`;
  if (/Assignment to constant/.test(message)) return 'You tried to change a const. A const can never point to a new value.';
  if (/before initialization/.test(message)) return `You use a value above the line that creates it. (${message})`;
  if (/Objects are not valid as a React child/.test(message)) return 'You put a whole object between tags. React can only show text, numbers and elements.';
  if (/Element type is invalid/.test(message)) return 'One of your tags is not a real component. Check its name and its import.';
  if (/Rendered (more|fewer) hooks/.test(message)) return 'The number of hooks changed between two renders. Never put a hook inside an if or after an early return.';
  if (/Invalid hook call/.test(message)) return 'A hook was called outside a component. Call hooks at the top of a component.';
  if (/Maximum call stack/.test(message)) return 'A function keeps calling itself and never stops.';
  if (/async Client Component|A component was suspended by an uncached promise/.test(message)) return 'A component can’t be an async function here. Load the data in an effect, or pass a saved promise to use().';
  return message.split('\n')[0].slice(0, 240);
}

/** A half-typed line is normal, so this sounds calm. */
export function syntaxHelp(line: number, message: string): string {
  if (/Unterminated string|Unterminated template/.test(message)) return `Line ${line}: a quote is opened but not closed yet.`;
  if (/already been declared/.test(message)) return `Line ${line}: ${message}. Pick another name, or remove one of them.`;
  if (/JSX|closing tag/i.test(message)) return `Line ${line}: a tag isn't closed yet. Every <Tag> needs a </Tag>, or ends with />.`;
  if (/await/.test(message)) return `Line ${line}: await only works inside an async function.`;
  return `Not complete yet. Look near line ${line}: a bracket, comma or quote may be missing.`;
}
