# কাজের হাট (Kajer Haat)

A website where people find plumbers, electricians, painters, cleaners, van drivers and other hands-on workers, and where those workers find jobs. Everything on screen is in Bangla.

It is a student project, built to run on free plans: Next.js on Vercel for the site and its server, and MongoDB Atlas for the database.

## Run it

You need Node 22.18 or newer.

```
npm install
npm run dev
```

Then open http://localhost:3000. The first start downloads a free MongoDB for your computer (about 900 MB, once) and keeps its data in `~/.cache/kajer-haat-db`. Nothing you do there reaches the real site. To use another database, copy `.env.example` to `.env.local`.

Other commands: `npm test`, `npm run typecheck`, `npm run build`.

`npm run preview` runs the finished build the same way. To try a customer and a worker at the same time, open http://localhost:3000 for one and http://127.0.0.1:3000 for the other, or use two browsers, because one browser is one person.

## Where to change things

| To change | Open |
| --- | --- |
| The site's name | `lib/brand.ts` |
| Kinds of work, colours, usual prices | `lib/trades.ts` |
| Areas | `lib/areas.ts` |
| Colours and sizes | top of `app/globals.css` |
| Alpona, jamdani, gamcha and shapla patterns | `public/art/` |
| The tappable house | `components/House.tsx` |

## How the back end works

| File | What it does |
| --- | --- |
| `server/api.ts` | Every address under `/api`, and what it answers |
| `server/login.ts` | Phone number and secret PIN, staying signed in, limits on guessing |
| `server/work.ts` | Workers, bookings, and what each person may see |
| `server/files.ts` | Photos and voice messages |
| `server/db.ts` | What is kept in the database |
| `lib/store.ts` | The only file through which the screens talk to the server |

- A person signs in with a phone number and a 4-digit PIN. Only a one-way hash of the PIN is stored. Five wrong tries lock the number for up to 15 minutes, and twenty for the day. No SMS is sent, so a number is **not proven** to belong to the person who typed it.
- The worker's phone number is shown to the customer only after the worker says yes. The customer's number and address stay hidden from workers until then too.
- A worker has one job at a time. If two workers press yes together, only the first gets the job.
- A request waits for a yes for 3 hours, or until the end of the chosen day.
- Screens ask the server for news every few seconds while somebody is looking at them.
- Photos and voice messages of a job delete themselves after 14 days.

## Sample workers

Made-up workers (`lib/people.ts`) are shown, marked “নমুনা”, for any work and area where no real worker is free. A sample worker says yes about six seconds after being called and has no phone number. Set `SAMPLE_WORKERS=false` to hide them.

## Putting it online

1. In the Vercel project, open **Storage** and add **MongoDB Atlas**: the **Free** plan, in the **Mumbai** region, where the server also runs (`vercel.json`).
2. Connect it to this project. Vercel adds `MONGODB_URI` by itself.
3. Deploy. `/api/health` answers `{"ok":true}` when the database is reached.

Without a database people can only look at the sample workers; signing in and calling do not work.

## Not built yet

An admin page, a way to get a forgotten PIN back, proving a phone number by SMS, and notifications while the site is closed.

## Ideas taken from platforms that worked

- The visit price is shown before booking (Urban Company).
- The customer chooses the person, and joining is free for workers (Angi, Digital Labour Chowk).
- Each worker shows how many people were happy (Yelp).
- Small areas, and a worker can switch themselves on or off (Snabbit, Pronto).
- One tap to call (Justdial), and one tap to hire the same person again.
