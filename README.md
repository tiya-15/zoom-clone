# Zoom-style meetings

A Next.js App Router client and a single FastAPI service for small browser meetings. Tiya is the demo user. Guests can edit their display names. Use sample data only because the demo directory is shared.

## Tech stack

Next.js App Router, React, JavaScript, plain CSS and Lucide icons on the client. FastAPI, SQLAlchemy, Pydantic and SQLite on the server. WebSockets exchange WebRTC signaling messages.

##DEMO LINK
https://tiya-zoom-clone.onrender.com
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

From backend with the environment active, run `python check.py` on a free port 8765. The check starts a separate server with a temporary SQLite database. From frontend run `npm test`, `npm run lint` and `npm run build`. The Node test runner uses browser doubles for media and socket unit tests. For the Render export run `SERVE_UI=1 npm run build -- --webpack` in Git Bash, then start the backend with `SERVE_UI=1 python -m uvicorn main:app` from backend. The combined service serves the UI at / and the health check at /health.

1. Schedule a future call and reload. Verify the title, time, duration and description. Try a past time and an unknown ID.
2. Start a new meeting. Copy the invitation into a second browser and enter a different guest name. Check the roster in both tabs.
3. Enable cameras and microphones with headphones. Verify two-way media, mute all, removal and host transfer. End for all and retry the link. The API should return 410.
4. Repeat across Wi-Fi and cellular using HTTPS. Check persistence across a server restart.

## Frontend architecture

All paths below start in frontend. Follow a meeting from the route to the browser APIs.

| Module | Responsibility |
| --- | --- |
| app/page.js and app/layout.js | Route entry, metadata and global CSS |
| features/dashboard | Dashboard owns the selected tab, query, current dialog, notices and active meeting. It loads the room bundle on demand. |
| features/account | Profile menu, optional account form and token lifecycle |
| features/meetings | Meeting forms, list and row rendering, validated requests and time conversion. useMeetings cancels stale reads and pauses polling during calls. |
| features/room | Room composes the gallery, toolbar and moderation panel. useRoom bridges React state to session.mjs, which owns one socket, local stream and peer map. webrtc.mjs handles SDP, ICE and track negotiation. |
| shared | FormDialog, HTTP transport and invitation helpers shared across features |

Keep new endpoint calls in the relevant feature service. Shared modules do not depend on features. Keep browser resources out of React render state unless they are needed for display. The session processes signaling messages in order except for the terminal ended event, which exits immediately. Dispose the session on unmount to release the camera, microphone, peer connections and socket.

## Interview guide and file map

- Why three core meeting tables? backend/models.py uses SQLAlchemy entities like JPA. One User owns many Meetings. Each Participant captures one attendance interval. Nullable user_id allows anonymous sessions. A unique public code is independent of the internal key.
- Where is the transaction? backend/database.py supplies a request session via Depends, similar to injecting a persistence context. backend/seed.py commits once and rolls back on failure. The demo email identifies Tiya on every startup.
- How do requests get checked? backend/schemas.py uses Pydantic like a Java DTO with Bean Validation. backend/main.py maps routes like a Spring REST controller. POST /instant and POST /meetings create records. GET /meetings lists them and GET /meetings/{code} checks availability.
- How does navigation work? frontend/app/layout.js provides the HTML shell. page.js renders features/dashboard/Dashboard.js, which switches views and stores invite IDs in the URL. shared/http.mjs handles HTTP errors. shared/invitations.mjs formats IDs and copies invitations. globals.css contains responsive layouts and toolbar styles.
- Why WebSockets? backend/rooms.py keeps a persistent channel per attendee. The server derives identity from each connection, checks the current host before moderation and forwards connection descriptions and network candidates. The first arrival hosts, even for a scheduled call. The next attendee takes over when the host leaves. Meeting ownership in SQLite is separate from live moderation.
- How does video travel? frontend/features/room/webrtc.mjs uses one WebRTC peer connection per other attendee. New arrivals make offers. Existing attendees answer. Reserved audio and video transceivers allow replaceTrack when a device starts. Cleanup stops capture and closes connections. Mesh upload grows with participant count.
- What does backend/check.py prove? Scheduling, lookup, instant creation, signaling between two clients, guest authorization and meeting closure. Browser media requires separate testing.

## Deployment

Push the project root to a public GitHub repository. Import backend as a Render Python web service. Install with `pip install -r requirements.txt` and run `uvicorn main:app --host 0.0.0.0 --port "$PORT" --workers 1`. Mount persistent storage at /data and set DB_PATH=/data/zoom.db. Without persistent storage redeployment may erase SQLite data.

Import frontend into Vercel as Next.js. Set NEXT_PUBLIC_API_URL to the HTTPS backend origin without a trailing slash before building. Set FRONTEND_URL on the API to the exact HTTPS frontend origin and restart. HTTPS enables device access and the client selects WSS. Check the production invitation URL and repeat verification above.

## Limits

Single process only because live rooms are in memory. Login is optional. No waiting room or verified participant identity. Anyone with access can start a scheduled call early. Duration is informational. Leaving allows rejoining until the host ends the meeting. Mute all depends on client cooperation and removal does not ban reentry. Profile and settings are informational. The UI is an independent approximation.

STUN alone cannot connect every network. For relay testing provide NEXT_PUBLIC_TURN_URL, NEXT_PUBLIC_TURN_USER and NEXT_PUBLIC_TURN_PASSWORD at build time with disposable test credentials. Browser variables are public. For real use issue short-lived credentials from a trusted server and add stricter room access controls, rate limits and a media server for larger rooms.


## Bonus features and interview walkthrough

The dashboard opens as Tiya without a login prompt. For optional authentication select **T > Switch account > New here? Sign up**. Give a display name, email and password of 8?128 characters. Sign-up logs you in. Click the avatar to log out and return to Tiya. The token lives in sessionStorage for this tab and expires on the server after 12 hours. Use a private window to test a separate account. Demo meetings stay shared. Each registered account sees only meetings it created. Knowing a meeting ID still permits joining without an account.

### Code ko kaise explain karein

1. **Database** - backend/database.py mein engine SQLite se connect karta hai. SessionLocal ek database session banata hai. get_db request ke baad session close karta hai. backend/models.py mein User, Meeting aur Participant main entities hain. Meeting.host_id owner batata hai. Participant ka ek record ek baar join karne ko represent karta hai. Password aur LoginSession optional account ke liye hain. backend/seed.py demo data ko repeat hone se bachata hai.
2. **Startup** - backend/main.py ka lifespan missing tables banata hai aur seed function chalata hai. Purani meetings delete nahi hoti. FastAPI ke route functions Spring ke controller methods jaise hain.
3. **Dashboard** - frontend/features/dashboard/Dashboard.js ka useState screen ka data yaad rakhta hai. useEffect API se profile aur meetings load karta hai. Meetings.js records ko upcoming aur recent groups mein dikhata hai. globals.css ki media queries small screens par layout badalti hain.
4. **Instant meeting** - Start meeting par features/meetings/service.mjs POST /instant bhejta hai. Backend 11 digit ID generate karke database mein save karta hai. Response ka code invite URL mein lagta hai. Room.js meeting screen dikhata hai.
5. **Join** - ID ya invitation URL se code nikalta hai. GET /meetings/{code} unknown ID ke liye 404 aur closed meeting ke liye 410 deta hai. Display name edit kar sakte hain.
6. **Schedule** - ScheduleFields.js inputs dikhata hai. features/meetings/service.mjs local time ko ISO timestamp mein convert karta hai. backend/schemas.py ka Schedule ek validated DTO hai. Backend future date aur duration check karke POST /meetings se save karta hai.
7. **Login** - Account.js form submit karta hai. backend/auth.py mein signup random salt ke saath scrypt hash save karta hai. Login password dobara hash karke compare karta hai. Server random token deta hai aur database mein uska SHA-256 hash store karta hai. shared/http.mjs Authorization header bhejta hai. Depends(current_user) token se user nikalta hai. Token absent ho toh Tiya, invalid ho toh 401. Logout session delete karta hai.
8. **Call** - backend/rooms.py WebSocket se participants ko connect karta hai. frontend/features/room/webrtc.mjs mein newcomer offer bhejta hai, existing browser answer bhejta hai. ICE candidates possible network routes batate hain. Audio/video WebRTC se jaate hain. Room.js mic, camera, participant list aur leave handle karta hai.
9. **Host** - Room mein pehle aane wala live host hai. Backend socket ID check karta hai. Mute all har client ko mic disable karne ka message bhejta hai. Remove selected socket close karta hai. Host leave kare toh next participant ko controls milte hain. Account ownership aur live host alag hain.

### Interview checks

- **REST aur WebSocket dono kyun?** Schedule ek request aur response hai. Live join, leave aur offers ke liye server ko kabhi bhi update bhejna padta hai.
- **Frontend validation kaafi hai?** Direct API request browser checks bypass kar sakti hai. Isliye backend dobara validate karta hai.
- **Hash aur encryption mein farq?** Password verify karne ke liye original value wapas nikalne ki zarurat nahi. Same salt se hash calculate karke compare karte hain.
- **Mobile test kaise karein?** Narrow viewport par header, actions, form aur participant panel check karein. Physical device calls ke liye HTTPS frontend aur accessible backend chahiye.

The automated check also covers duplicate registration, wrong password, session revocation, meeting ownership, mute signaling and participant removal. This is an assignment demo. No email verification, password reset, login throttling or automatic cleanup of expired sessions. Use test credentials only.
