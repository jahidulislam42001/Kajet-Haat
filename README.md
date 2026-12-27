# কাজের হাট (Kajer Haat)

A website where people find plumbers, electricians, painters, cleaners, van drivers and other hands-on workers, and where those workers find jobs. Everything on screen is in Bangla.

This is the **front end only**. There is no server or database yet.

## Run it

You need Node 22.18 or newer.

```
npm install
npm run dev
```

Then open http://localhost:3000. Other commands: `npm test`, `npm run typecheck`, `npm run build`.

## Where to change things

| To change | Open |
| --- | --- |
| The site's name | `lib/brand.ts` |
| Kinds of work, colours, usual prices | `lib/trades.ts` |
| Areas | `lib/areas.ts` |
| Colours and sizes | top of `app/globals.css` |
| Alpona, jamdani, gamcha and shapla patterns | `public/art/` |
| The tappable house | `components/House.tsx` |

## What is only a sample

- The workers, customers and job requests are made up (`lib/people.ts`).
- A sample worker says yes about six seconds after being called.
- The login code appears on screen. No SMS is sent.
- Sample people have no phone number, so the call button only shows a note.
- Everything a visitor enters stays in their own browser. Two phones cannot see each other's jobs.

## What the back end will replace

`lib/store.ts` holds everything the site remembers, and `lib/people.ts` supplies the workers. The screens only talk to those two files, plus `PhoneCheck` in `components/Forms.tsx` for the login code.

## Ideas taken from platforms that worked

- The visit price is shown before booking (Urban Company).
- The customer chooses the person, and joining is free for workers (Angi, Digital Labour Chowk).
- Each worker shows how many people were happy (Yelp).
- Small areas, and a worker can switch themselves on or off (Snabbit, Pronto).
- One tap to call (Justdial), and one tap to hire the same person again.
