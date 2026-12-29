# MateMatch

MateMatch helps people find a room, compare living preferences and start a conversation with a prospective roommate. A React client and Express API run on one local server, with MongoDB for accounts, listings, messages and photos.

![MateMatch discovery page with fictional listings](docs/discover.jpg)

## Run locally

Install Node.js 24 and start MongoDB Community Server on port 27017. From the folder containing package.json, run

```sh
npm ci
npm run dev
```

Open [MateMatch](http://127.0.0.1:5174). No environment file is required. Stop the process with Ctrl+C. Vite refreshes frontend changes automatically. Restart the process after backend edits.

## Try the demo

1. Choose **Explore shared demo**. The sample account is shared, so use fictional information only. Demo changes persist. A fresh database starts with six sample ads.
2. Filter by city, room type or rent. Open a photo for the full image, or select **View details** for rent, occupancy and preferences.
3. Choose **Match percentage** on another member’s listing. Compare both profiles and review the shared answers underneath the score.
4. Edit **About** to change living preferences. Use **Connect** to post an ad, add photos and describe current residents with their permission.
5. To test chat, create two regular accounts in separate browser profiles. Save each recovery code privately. Post a listing with one account and use the other to open the comparison and send a message. Real accounts and demo profiles use separate feeds.

## How matching works

[The scoring function](frontend/src/compatibility.js) compares sleep routine, food habits, cleaning, noise, guests, age, alcohol, smoking, languages and interests. Only categories answered and shared by both members count. Each eligible category has the same weight. Single answers match exactly. Languages and interests use the number of shared choices divided by the number of distinct choices across both profiles.

For example, matching sleep routines, different food habits and one shared language out of two give an average of 50%. If no categories can be compared, the app shows an explanation. The score describes profile overlap. It does not predict whether two people will get along.

## Architecture and data

- **Client** uses React, React Router, Vite and responsive CSS. Best match sorting and side-by-side comparisons use the same function.
- **API** uses Express, cookie sessions, scrypt password hashing and single-use recovery codes. The server checks ownership before ad edits and verifies uploaded image ownership.
- **MongoDB** stores users, ads, sessions, images and messages. Indexes support unique emails, session expiry, message lookups and photo references.
- **Photos** are limited to 5 MB each. Sharp resizes and converts JPEG, PNG and WebP uploads to WebP.
- **Chat** polls every three seconds. A single tick means the server accepted a message. Two ticks mean the recipient’s client acknowledged delivery. Blue ticks mean the conversation was open in a visible tab.

## Tests and compiled build

```sh
npm test
npm run build
npm start
```

The integration suite creates and removes a randomly named test database on local MongoDB. It tests account recovery, visibility, request origin checks, profile persistence, demo separation, ownership, photos, ads and message receipts. Unit tests cover scoring. Stop the dev server before running the compiled app on the same port.

## Configuration and privacy

Copy .env.example to .env only if you need overrides. Set MONGODB_URI to a dedicated database URI including the database name. PORT defaults to 5174. DEMO defaults to enabled during development and disabled for the compiled server. The example configuration disables demo login. Keep credentials and database exports out of Git.

Signed-in members can see profile details and photos in their account group. Alcohol, smoking and health notes are private unless individually shared with all signed-in members in that group. Health notes never contribute to the score. Avoid storing sensitive information in a portfolio demo.

## Deployment scope

This project is configured for local demonstrations on loopback. Before a public launch, configure HTTPS and trusted proxy handling, restrict database access, test backups and restoration, define retention and upload cleanup, and add moderation and account verification. Removed uploads can remain in MongoDB. Messages and health notes are stored in readable form in the database. Feeds and message history currently load in full. Plan pagination before scaling.

## Sample assets

The illustration is original AI-generated artwork. The icon is an original SVG. The four demonstration interiors are downloaded from Unsplash and are unrelated to the fictitious sample locations.

- https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=900&q=80
- https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=900&q=80
- https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=900&q=80
- https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=900&q=80

Icons use lucide-react. Fonts use Fontsource Inter and Poppins. Package licenses are included with installed dependencies.
