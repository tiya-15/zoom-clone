# Zoom-style meetings

A Next.js App Router client and a single FastAPI service for small browser meetings. Tiya is the demo user. Guests can edit their display names. Use sample data only because the meeting directory is public.

## Run locally in Git Bash

Use Python 3.14 and Node 24. From the project root, open two terminals. In an existing checkout with an installed venv you can skip creation and installation.

```bash
cd backend
py -3.14 -m venv venv
source venv/Scripts/activate
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload
```

```bash
cd frontend
npm ci
npm run dev
```

Open http://localhost:3000 and http://127.0.0.1:8000/docs. Startup creates backend/zoom.db and seeds one user and three meetings on an empty database. Restarting preserves meetings. SQLite stores UTC and the browser shows local time.

## Verify

From backend with the environment active, run `python check.py` on a free port 8765. The check starts a separate server with a temporary SQLite database. From frontend run `npm run lint` and `npm run build -- --webpack`.

1. Schedule a future call and reload. Verify the title, time, duration and description. Try a past time and an unknown ID.
2. Start a new meeting. Copy the invitation into a second browser and enter a different guest name. Check the roster in both tabs.
3. Enable cameras and microphones with headphones. Verify two-way media, mute all, removal and host transfer. End for all and retry the link. The API should return 410.
4. Repeat across Wi-Fi and cellular using HTTPS. Check persistence across a server restart.

## Interview guide and file map

- Why three tables? backend/models.py uses SQLAlchemy entities like JPA. One User owns many Meetings. Each Participant captures one attendance interval. Nullable user_id allows anonymous sessions. A unique public code is independent of the internal key.
- Where is the transaction? backend/database.py supplies a request session via Depends, similar to injecting a persistence context. backend/seed.py commits once and rolls back on failure. The demo email identifies Tiya on every startup.
- How do requests get checked? backend/schemas.py uses Pydantic like a Java DTO with Bean Validation. backend/main.py maps routes like a Spring REST controller. POST /instant and POST /meetings create records. GET /meetings lists them and GET /meetings/{code} checks availability.
- How does navigation work? frontend/app/layout.js provides the HTML shell. page.js switches views using React state and stores invite IDs in the URL. api.js centralizes HTTP errors, ID formatting and clipboard access. globals.css contains responsive layouts and toolbar styles.
- Why WebSockets? backend/rooms.py keeps a persistent channel per attendee. The server derives identity from each connection, checks the current host before moderation and forwards connection descriptions and network candidates. The first arrival hosts, even for a scheduled call. The next attendee takes over when the host leaves. Meeting ownership in SQLite is separate from live moderation.
- How does video travel? frontend/app/Room.js uses one WebRTC peer connection per other attendee. New arrivals make offers. Existing attendees answer. Reserved audio and video transceivers allow replaceTrack when a device starts. Cleanup stops capture and closes connections. Mesh upload grows with participant count.
- What does backend/check.py prove? Scheduling, lookup, instant creation, signaling between two clients, guest authorization and meeting closure. Browser media requires separate testing.

## Deployment

Push the project root to a public GitHub repository. Import backend as a Render Python web service. Install with `pip install -r requirements.txt` and run `uvicorn main:app --host 0.0.0.0 --port "$PORT" --workers 1`. Mount persistent storage at /data and set DB_PATH=/data/zoom.db. Without persistent storage redeployment may erase SQLite data.

Import frontend into Vercel as Next.js. Set NEXT_PUBLIC_API_URL to the HTTPS backend origin without a trailing slash before building. Set FRONTEND_URL on the API to the exact HTTPS frontend origin and restart. HTTPS enables device access and the client selects WSS. Check the production invitation URL and repeat verification above.

## Limits

Single process only because live rooms are in memory. No login, waiting room or identity verification. Anyone with access can start a scheduled call early. Duration is informational. Leaving allows rejoining until the host ends the meeting. Mute all depends on client cooperation and removal does not ban reentry. Profile and settings are informational. The UI is an independent approximation.

STUN alone cannot connect every network. For relay testing provide NEXT_PUBLIC_TURN_URL, NEXT_PUBLIC_TURN_USER and NEXT_PUBLIC_TURN_PASSWORD at build time with disposable test credentials. Browser variables are public. For real use issue short-lived credentials from a trusted server and add authentication, access controls, rate limits and a media server for larger rooms.
