# Video Conferencing Platform (Zoom Clone)

**[Open the live demo](https://tiya-zoom-clone.onrender.com/)**

Start a video meeting, invite others, or schedule a call. The dashboard opens as **Tiya** so you can try the app without signing up.

## Try a meeting

1. Select **New Meeting** and then **Start meeting**.
2. Click **Invite** and open the copied link in a second browser or on another device. You can also join with the 11-digit meeting ID.
3. Enter a display name and select **Join**. The microphone and camera start off.
4. Open **Participants** to manage the call. The host can mute everyone, remove a participant, or select **End for all**.

Use **Schedule Meeting** to set a topic, date, time and duration. The dashboard shows upcoming and recent meetings in your local time.

## Tech stack

| Part | Technology |
| --- | --- |
| Frontend | Next.js, React, JavaScript, CSS |
| Backend | Python, FastAPI, WebSockets |
| Database | SQLite with SQLAlchemy |
| Audio and video | WebRTC |
| Hosting | Render |

## Run locally

Install Python 3.14 and Node.js 24. Open two Git Bash terminals in the project root on Windows.

**Terminal 1 · Backend**

```bash
cd backend
py -3.14 -m venv venv
source venv/Scripts/activate
python -m pip install -r requirements.txt
python -m uvicorn main:app --reload
```

**Terminal 2 · Frontend**

```bash
cd frontend
npm ci
npm run dev
```

Open [the dashboard](http://localhost:3000) or [the API docs](http://127.0.0.1:8000/docs).

## Demo notes

- The shared demo account starts with three sample meetings. Use sample information only. For a separate account, select **T → Switch account**.
- The first person in an empty room becomes the host. If the host leaves, the next participant takes over. **End for all** closes the meeting and expires its link.
- Render's free instance may take a moment to wake up. New SQLite records can be lost on restart or redeployment.
- Some networks require a TURN relay for audio and video.

<details>
<summary>Run tests and build</summary>

In `backend`, activate the virtual environment and run `python check.py`. The test uses a temporary database.

In `frontend`, run `npm test`, `npm run lint` and `npm run build`. For the combined Render deployment, build with `SERVE_UI=1 npm run build -- --webpack` and start FastAPI with `SERVE_UI=1`.

</details>
