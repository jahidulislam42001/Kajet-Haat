# কাজের হাট (Kajer Haat)

A website where people find plumbers, electricians, painters, cleaners, van drivers and other hands-on workers, and where those workers find jobs. Everything on screen is in Bangla, except the admin pages, which are in English or Bangla.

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
| The footer and its links | `components/Foot.tsx` |
| The words on About us, Feedback and Contact | `app/about`, `app/feedback`, `app/contact` |
| The admin pages | `app/admin`, `components/admin` |
| Words the admin pages share, and the ready-made reasons for a ban | `lib/admin-words.ts` |

## How the back end works

| File | What it does |
| --- | --- |
| `server/api.ts` | Every address under `/api`, and what it answers |
| `server/login.ts` | Phone number and secret PIN, staying signed in, limits on guessing |
| `server/work.ts` | Workers, bookings, and what each person may see |
| `server/files.ts` | Photos and voice messages |
| `server/admin.ts` | Every address under `/api/admin`, and what an admin may do |
| `server/admins.ts` | Admin accounts: asking for one, approval, signing in, passwords |
| `server/records.ts` | The admin's view of the database, and deleting from it |
| `server/mail.ts` | Emails to admins |
| `server/db.ts` | What is kept in the database |
| `lib/store.ts` | The only file through which the screens talk to the server |

- A person signs in with a phone number and a 4-digit PIN. Only a one-way hash of the PIN is stored. Five wrong tries lock the number for up to 15 minutes, and twenty for the day. No SMS is sent, so a number is **not proven** to belong to the person who typed it.
- The worker's phone number is shown to the customer only after the worker says yes. The customer's number and address stay hidden from workers until then too.
- A worker has one job at a time. If two workers press yes together, only the first gets the job.
- A request waits for a yes for 3 hours, or until the end of the chosen day.
- Screens ask the server for news every few seconds while somebody is looking at them.
- Photos and voice messages of a job delete themselves after 14 days.

## The admin section

It is at `/admin`, linked from the footer. Admin accounts are separate from customers and workers.

1. Somebody signs up at `/admin/signup` with their full name, an email address and a password, typed twice.
2. The owner gets an email about it, with links to approve or refuse the account.
3. Once approved, the page they signed up on says so, they get an email too, and they can log in.

Nobody checks that the email address really belongs to them, so the owner should approve only somebody who told them about it.

The owner is whoever has the address in `SMTP_USER` (or `ADMIN_INBOX`, when that is set). The owner signs up in the same way and approves it from their own mailbox. No other admin can delete the owner's account.

An admin sees the figures, people, jobs, who is in touch with whom, what the database holds, and a log of what every admin did. They can ban a person with a reason and bring them back straight from the list, note that a phone number was checked by calling it, stop a job, and delete records. They see home addresses and the photos of a job too. They **cannot** see PINs, passwords, login codes, or what anybody says in a voice message, and nobody can delete the log.

There is no chat on the site. The Contacts page is made from the bookings: every customer with every worker they booked, how often, when last, and whether they have each other's number. Phone calls happen outside the site, so they cannot be listed.

Emails are sent through a Gmail address. Turn on 2-step verification for it, make an [app password](https://myaccount.google.com/apppasswords), and add `SMTP_USER` (the address) and `SMTP_PASSWORD` (the app password) to the Vercel project, then deploy again. Until then nobody new can become an admin. See `.env.example` for the optional settings.

On your own computer no email is needed: letters are shown on the screen, and a button logs you in as a demo admin. Neither exists on the real site.

### English and Bangla

The admin pages are in English, and a switch at the top turns them, their messages and their emails into Bangla. The switch beside it turns the admin pages dark. Each browser remembers both choices. The public side is in Bangla only.

Every text there is written once in both languages, side by side: `t("People", "মানুষ")`. A person who is banned, or whose job is stopped, is told the reason, so the ready-made reasons are saved in Bangla and only translated on the admin's screen.

## Sample workers

Made-up workers (`lib/people.ts`) are shown, marked “নমুনা”, for any work and area where no real worker is free. A sample worker says yes about six seconds after being called and has no phone number. Admins find them on the People page, after the real people, and can take one off the site or bring them back. Which ones are hidden is kept in the database. Set `SAMPLE_WORKERS=false` to hide them all.

## Putting it online

1. In the Vercel project, open **Storage** and add **MongoDB Atlas**: the **Free** plan, in the **Mumbai** region, where the server also runs (`vercel.json`).
2. Connect it to this project. Vercel adds `MONGODB_URI` by itself.
3. Deploy. `/api/health` answers `{"ok":true}` when the database is reached.

Without a database people can only look at the sample workers; signing in and calling do not work.

## Not built yet

The words on About us, Feedback and Contact, a way to get a forgotten PIN back, proving a phone number by SMS, and notifications while the site is closed.

## Ideas taken from platforms that worked

- The visit price is shown before booking (Urban Company).
- The customer chooses the person, and joining is free for workers (Angi, Digital Labour Chowk).
- Each worker shows how many people were happy (Yelp).
- Small areas, and a worker can switch themselves on or off (Snabbit, Pronto).
- One tap to call (Justdial), and one tap to hire the same person again.
