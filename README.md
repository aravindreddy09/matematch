# MateMatch

A local full-stack roommate finder built with React, JavaScript, React Router, Vite, Node.js, Express and MongoDB. This is a self-contained copy based on the code and design discussed in chat. Keep your earlier project in its own folder.

## Start on Windows

1. Extract the entire archive. In VS Code, choose **File → Open Folder** and open the **MateMatch** directory that directly contains this README and package.json.
2. Use Node.js 24 and a running MongoDB Community Server. MongoDB Compass alone is a database viewer. If MongoDB was installed as a Windows service, open Services and start **MongoDB**. For a different connection, see below.
3. Choose **Terminal → New Terminal**. Run these commands from that single project root.

```powershell
npm ci
npm run dev
```

Open [MateMatch](http://127.0.0.1:5174) in your browser. One process runs the API and Vite. Leave it running. Press Ctrl+C to stop it. Run npm ci only for initial installation or when dependencies change. PowerShell users can use npm.cmd if script execution is disabled.

If a server already uses port 5174, set `$env:PORT="5175"` in that terminal before starting. Open the address the server prints. This project can run at the same time as an old Vite project on 5173.

## Try the app

- Click **Explore demo** for a shared local sample account with six illustrative ads. Demo changes persist in the database. Use fictitious information. Demo members do not automatically reply.
- Choose **Create account** for your own account. Use a ten-digit mobile number and a password of 8 to 128 characters. Save your one-time recovery code privately. Sign in, complete your profile, and select your interests. A reset requires the saved code and replaces it with a new one.
- Home shows a mixed list of rooms and roommate requests. Search by name or area, change the city in the header, filter type or rent, sort by common interests, bookmark an ad or open its details.
- In **Connect**, publish either kind of listing. Include up to four photos. Use **My ads** to edit, mark unavailable, reactivate or delete. The first photo is the cover. The API converts uploaded JPEG, PNG and WebP images to WebP and removes metadata.
- To try messaging, register two accounts in separate browser profiles or one regular and one private window. Post a listing with the first account. Open it with the second and choose Message. The first account gets an unread indicator and a notification in the bell menu. Messages refresh every 3 seconds. Listings refresh on navigation and every 15 seconds. Both windows must use the same server.
- The Interests page ranks people by the number of interests you share. It shows the exact overlap. This is a simple count, not a prediction. The Account page shows your own contact details and lets you edit your public profile. No government ID is required or collected.

## Configuration

No .env file is needed for a local MongoDB server. The development command prints a harmless notice if it is absent. To customize settings, copy .env.example to .env and edit the copy. Use a dedicated database, for example `mongodb://127.0.0.1:27017/matematch`. Include the database name in the URI. Keep .env private. To use only real signups, set DEMO=false. Sample records remain in the database but are hidden from discovery. Use a separate database for live data.

## Check or build

```powershell
npm test
npm run build
npm start
```

Tests use a temporary database with a random name on local MongoDB at port 27017 and remove it afterwards. They exercise two users, sessions, recovery, profile privacy, listing ownership, uploads, bookmarks, availability and chat. Stop the dev process before running npm start on the same port. The compiled app runs locally without demo access unless DEMO=true is explicitly configured.

## Where the code lives

| Path | Responsibility |
| --- | --- |
| frontend/src/main.jsx and App.jsx | Browser router, signed-in layout, profile setup, bottom navigation, notifications |
| frontend/src/pages | Login, registration and recovery in Login.jsx, Home, Chats, Interests, Connect and Account |
| frontend/src/components | Listing cards, profile avatars, photo uploader, inputs and dialogs |
| frontend/src/api.js | API requests, currency, timestamps and shared-interest comparisons |
| frontend/src/App.css | Desktop and phone layouts, colours and typography |
| backend/server.js | MongoDB connection and local HTTP server |
| backend/api.js | Authentication, member profiles, advertisements, file access, bookmarks and messages |
| backend/seed.js | Optional sample members and ads |
| tests/api.test.js | Automated MongoDB integration tests |

## Scope

Designed for local development and college demonstrations. The server binds to loopback. Sessions use HTTP-only cookies with seven-day expiry. Passwords are salted and hashed using scrypt. Email and phone ownership are not verified. Recovery uses the offline code only. Messages and listings are stored on the server. Uploaded files can remain in the database after removal from a listing. Before public use, plan HTTPS, access controls for deployment, abuse handling, identity and contact verification, upload cleanup, backups, retention and paginated queries. Do not enter sensitive data into the sample account.

## Sample assets

The illustration is original AI-generated artwork. The icon is an original SVG. The four demonstration interiors are downloaded from Unsplash and are unrelated to the fictitious sample locations.

- https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&q=80
- https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=900&q=80
- https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=900&q=80
- https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=900&q=80

Icons use lucide-react. Fonts use Fontsource Inter and Poppins. Package licenses are included with installed dependencies.
