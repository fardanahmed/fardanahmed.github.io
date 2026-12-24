---
title: The page that brought back old bank details
description: A settings form that kept a copy of everything overwrote newer data from another device. Why that happens in React, the fix, and what it does not cover.
date: 2026-12-24
project: till-paid
---

A tutor has the settings page of my booking app open on a phone. On a computer they change their payment details to a new bank account. Back on the phone they correct one word in "What you teach" and press save.

The word was saved. The new bank account was gone, and the old one was back.

[Till Paid](https://till-paid.vercel.app/) (called NexusHQ in its first days) shows those payment details to students, and students send money there. So this fault could have cost somebody a month's fee. It came up in a test account, when I had Claude Code try to break a new release. No tutor had used the app yet.

## A copy of everything

This is how the form started:

```tsx
const [p, setP] = useState(profile);
const set = (part: Partial<Profile>) => setP({ ...p, ...part });
```

[src/components/Settings.tsx before the fix](https://github.com/fardanahmed/till-paid/blob/ea469cafd0608f04e2665af19a600f317801dc8c/src/components/Settings.tsx#L18-L22)

`useState(profile)` reads the profile once, when the form opens. From then on the form has its own copy of every setting: name, prices, hours, payment details. Saving sent the whole copy.

Nothing in there looks wrong, and it works as long as the page is opened, used and closed. But people leave pages open, and an app on the home screen can stay open for days.

There was a clue on the screen the whole time. The app loads the newest settings every minute, and the form compared them with its own copy to decide whether to show "You have unsaved changes". After the change on the computer, the phone showed that line although nobody had typed a word. The form had noticed the difference and drew the wrong conclusion.

## Keep the edits, not the copy

The form does not need to remember the settings. It needs to remember what was typed:

```tsx
// Only what was changed here. The rest follows other devices: this page can stay open for days.
const [edits, setEdits] = useState<Partial<Profile>>({});
const p = { ...profile, ...edits };
```

[src/components/Settings.tsx, lines 18 to 20](https://github.com/fardanahmed/till-paid/blob/d0df43712f32ce5f74cf577fa599637e3ae734aa/src/components/Settings.tsx#L18-L20)

`p` is worked out again on every render. A field nobody touched shows the newest value from the server, and a field someone typed in shows what they typed. The rest of the form did not change, because it still reads from `p`.

Saving puts the edits on top of the newest version:

```tsx
const now = await api<Profile>('/coach/profile', { signedIn: true });
const body = { ...now, ...edits };
```

[src/components/Settings.tsx, lines 33 and 34](https://github.com/fardanahmed/till-paid/blob/d0df43712f32ce5f74cf577fa599637e3ae734aa/src/components/Settings.tsx#L33-L34)

## The same fault in one second

The old copy could also lose text without a second device. The settings page has a button that makes a calendar link. While the link was being made, you could go on typing. When the answer came, the code called `setP({ ...p, ...part })` with the `p` from the moment of the click, and the text typed since then disappeared.

React has an answer for that. A setter can take a function and gets the current value:

```tsx
const set = (part: Partial<Profile>) => setEdits((e) => ({ ...e, ...part }));
```

[src/components/Settings.tsx, line 24](https://github.com/fardanahmed/till-paid/blob/d0df43712f32ce5f74cf577fa599637e3ae734aa/src/components/Settings.tsx#L24)

It is the same mistake at two speeds. Both times an old value was written back because nobody asked whether it was still true.

## What this does not cover

The problem has a name, the lost update. The usual answer is a version number. The server sends one along with the data, the browser sends it back when saving, and the server refuses when it is no longer the newest. HTTP has the headers for it, `ETag` and `If-Match`, and [a W3C note from 1999](https://www.w3.org/1999/04/Editing/) describes how to use them against this fault.

I did not build that here, and there are two gaps:

- Between reading the newest version and saving there is a moment where another device could save. It is the time of one request.
- The list of lessons counts as one field. Two devices that both edit the lessons at the same time still overwrite each other.

An account on Till Paid belongs to one person. For both gaps that person would have to save on two devices within the same moment. A refused save would then ask them to settle a conflict with themselves. With several people in one account I would add the version number.

## The test

The test signs up a tutor and opens the settings. Then it changes the payment details through the API, like a second device. After that it types into another field on the page that has been open all along, saves, and reads the profile back:

```ts
expect(await profile()).toMatchObject({
  headline: 'Physics for O Level',
  payInstructions: 'Meezan Bank 0101',
});
```

[tests/e2e/booking.spec.ts, lines 749 to 752](https://github.com/fardanahmed/till-paid/blob/d0df43712f32ce5f74cf577fa599637e3ae734aa/tests/e2e/booking.spec.ts#L749-L752)

I had 44 browser tests before this one. None of them left a form open while the data changed somewhere else. That is now a question I ask about every form: what happens if it was opened yesterday?
