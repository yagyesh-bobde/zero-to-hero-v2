import { Bell, Sandwich } from 'lucide-react';
import { AppIcon, Bar, C, LockClock, Move, Note, Phone, Photo, Tag, Tap } from '../pic';
import type { Idea } from '../types';

export const ideas: Idea[] = [
  {
    id: 'custom-notification-layout',
    name: 'Notification with your own layout',
    what: 'You draw the inside of the notification yourself: your colours, a progress bar, small pictures.',
    use: 'A bakery app shows four little steps: ordered, in the oven, packed, ready.',
    android: { since: 'Android 7', effort: 'native', note: 'From Android 12 the system always keeps its own frame around your part.' },
    ios: { since: 'iOS 10', effort: 'target', note: 'Only after a long press.' },
    how: 'Android: a layout file in XML and some Kotlin with `RemoteViews`. iOS: a separate small program called a **notification content extension**.',
    trap: 'You get very little room, and only a short list of building blocks. No text fields, no scrolling, no React components.',
    makers: 'The small icon can look different from phone to phone.',
    docs: [
      { title: 'Android docs: custom notifications', url: 'https://developer.android.com/develop/ui/views/notifications/custom-notification' },
      { title: 'Apple docs: customizing notifications', url: 'https://developer.apple.com/documentation/usernotificationsui/customizing-the-appearance-of-notifications' },
    ],
    lesson: 'possible/custom-notifications',
    words: 'RemoteViews DecoratedCustomViewStyle UNNotificationContentExtension custom view',
    hidden: true,
    picture: {
      beats: 4,
      still: 3,
      alt: 'A plain notification opens and shows a drawn row of four baking steps with a progress bar.',
      draw: (beat) => (
        <Phone os="android" wall="dark">
          <LockClock y={34} />
          <Move y={beat === 0 ? 20 : 0} show={beat > 0}>
            <Note y={50} title="Corner Bakery" text={beat < 2 ? 'Your bread is in the oven' : 'In the oven'} fill={C.amber} of={Sandwich} h={beat < 2 ? 30 : 52}>
              <Move show={beat >= 2}>
                <Bar x={14} y={83} w={92} h={5} value={beat >= 3 ? 0.66 : 0.33} fill={C.amber} />
                {[0, 1, 2, 3].map((i) => (
                  <circle key={i} cx={16 + i * 29.5} cy={94} r={2.6} fill={i <= (beat >= 3 ? 2 : 1) ? C.amber : C.line} />
                ))}
              </Move>
            </Note>
          </Move>
          <Tap x={98} y={62} on={beat === 1} />
        </Phone>
      ),
    },
  },
  {
    id: 'big-picture',
    name: 'Notification with a big picture',
    what: 'A photo inside the notification. You see it before you open the app.',
    use: 'A bird club sends a photo of the owl somebody saw a minute ago.',
    android: { since: 'Any version', effort: 'library' },
    ios: { since: 'iOS 10', effort: 'target', note: 'A small helper program downloads the photo.' },
    how: 'Android: one setting in a notification library. iOS: the library shows you how to add a **notification service extension**.',
    trap: 'The picture has to download first. On a slow network the notification comes without it.',
    docs: [
      { title: 'Android docs: expanded notifications', url: 'https://developer.android.com/develop/ui/views/notifications/expanded' },
      { title: 'Apple docs: modifying content', url: 'https://developer.apple.com/documentation/usernotifications/modifying-content-in-newly-delivered-notifications' },
    ],
    words: 'BigPictureStyle rich push image attachment',
    picture: {
      beats: 3,
      still: 2,
      alt: 'A notification grows and shows a photo.',
      draw: (beat) => (
        <>
          <Phone os="ios" wall="dark" cx={96}>
            <LockClock y={34} />
            <Move y={beat === 0 ? 30 : 0} show={beat > 0}>
              <Note y={46} title="Bird club" text="Look who is back!" fill={C.green} of={Bell} h={beat === 2 ? 56 : 28}>
                <Move show={beat === 2}>
                  <Photo x={11} y={72} w={98} h={27} />
                </Move>
              </Note>
            </Move>
            <Tap x={60} y={64} on={beat === 1} hold />
          </Phone>
          <Move show={beat > 0}>
            <AppIcon x={204} y={62} fill={C.green} of={Bell} badge="1" />
            <Tag x={204} y={104} sub="long press">
              Photo
            </Tag>
          </Move>
        </>
      ),
    },
  },
];
