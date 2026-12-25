# Use Frameboard with an AI client

**English** · [Deutsch](API.de.md) · [Open the skill](skills/frameboard/SKILL.md) · User guide from page 49

## Try it in five minutes

1. Start the desktop app (0.1.5 or later) with a practice project. Keep a backup of important work with **Export project**. Stay in the storyboard table for this example.
2. Open **Frameboard → Settings** or **Project → Settings**. Scroll to **Local API for AI tools**. Choose **Read only**. An API badge appears at the bottom of the window. Leave LAN sharing off.
3. Choose an AI client that can run local tools on the same computer under your account. Give it the extracted `skills/frameboard/SKILL.md` file as instructions. Clients with Agent Skills support can import the frameboard skill folder. Its example uses Python 3.9 or later with no extra packages. A text-only chat or a remote terminal cannot reach the app.
4. Ask “Read the skill file. List the titles and durations of the first three scenes in Frameboard.” Compare its answer with the window.
5. Click the API badge with the cross. In Settings choose **Edit**. Ask “Append a three-second scene called Platform.” Then “Change the new scene to five seconds and use the first gallery picture.” Omit the picture request if the gallery is empty. The table saves immediately.
6. “Push in from full frame to half width at the centre. Start preview.” Press Esc to close preview. “Undo only your last change.” Check the framing and duration. You can also use Undo in the window.
7. Click the badge or **Settings → Turn off API** to end access. Completed edits stay in place. The API is off at the next launch.

## What am I sharing?

Frameboard has no built-in language model and requires no provider account. Its API listens only on this computer. Other programs under the same user account can use it while enabled. Trust the tools you allow. Cloud clients may send text and drafts to their provider even in read-only mode. For confidential work choose a local model and tools without external data transfer. The API limits its own commands only. Programs with independent file access retain their existing permissions.

The API operates on the open window. While a draft is open, it can edit only visual fields of that scene. A connected tablet sees completed drawing changes. If you opened or edited the draft yourself, use **Done** or cancel in the editor. There is no API command to discard a draft, delete a scene, open another project, read arbitrary files or run programs.

External editing of `board.json` remains available. It contains saved work only. Close the draft and turn off the API first. Read the current file, preserve IDs and unknown fields and compare with the original before replacing it. Respect the `.lock` file. Use the two workflows separately.

## JSON API v1 for tool authors

The [single skill file](skills/frameboard/SKILL.md) includes a runnable Python client. Read the session file only inside the local process. Find it at `~/.local/state/frameboard/api.json` on Linux or `%LOCALAPPDATA%\Frameboard\api.json` on Windows. The port and token fields are valid for this activation only. Never display the file or HTTP headers, copy them into the project or paste them in chat. Activation fails if another window already holds a grant or the profile is inaccessible.

Send one request at a time directly to `POST http://127.0.0.1:<port>/v1` with `Content-Type: application/json` and `Authorization: Bearer <token>`. Use no proxy or redirects. Requests are limited to 128 KiB. Foreign hosts, requests with Origin or Sec-Fetch headers and wrong keys are rejected. No firewall rule is needed.

| op | Other fields | Result |
| --- | --- | --- |
| status | none | version, mode, revision, title, scenes with id/title/duration, gallery with id/title, optional selected and draft scene IDs, preview, canSave, canUndo, canRedo |
| scene | id | revision, draft boolean and scene with notes, timing, image reference and local marks. No media or source paths |
| select, open | id | Select a row or open a draft |
| create, edit | changes, plus id for edit | Append or patch a scene. affected gives the scene ID |
| move | id, position | Final position starting at 1 |
| preview, stop | id for preview only | Preview from the scene or close preview |
| save | id | Apply and close an API-owned draft if canSave is true |
| undo, redo | none | Step through API edits in the current scope |

All commands from **select** onwards also require **revision** from the last reviewed response and **Edit** access. Each success returns updated status. Use stable IDs instead of row numbers. Here is an example using the skill’s Python helper for an authorised new scene in table view.

```python
s = frame("status")
s = frame("create", revision=s["revision"], changes={"title":"Platform", "duration":3})
sid = s["affected"]
s = frame("edit", revision=s["revision"], id=sid, changes={"duration":5})
s = frame("edit", revision=s["revision"], id=sid,
          changes={"cameraMove":{"start":[0,0,1280], "end":[320,180,640]}})
s = frame("undo", revision=s["revision"])
```

### What can changes contain?

- Table only, in addition to visual fields · `duration` in seconds from 0.01 to 86400 in hundredths and `title action direction acting mood lighting effects music lyrics shot sound dialogue`. Text up to 16,000 UTF-16 units.
- `galleryId` replaces the background with an existing gallery image. Changing the image resets crop, appearance, filter and video offset. `transitionDuration` ranges from 0.01 seconds to the scene duration. Stored `transition` values are Schnitt, Überblendung, Schwarzblende, Weißblende, Wischblende rechts, Wischblende links, Diagonalblende, Irisblende, Schieben links and Schieben rechts.
- `cameraMove` sets start and end as [left, top, width] at 16:9 inside 1280 × 720, minimum width 64. Optional curve is smooth, linear, easeIn or easeOut. The move spans the whole scene and reuses existing start/end IDs.
- `add` inserts one mark. For pen use points with 2–4096 [x,y] pairs. For arrow or text supply points a and b. Also supply text for a text mark. Optional color is #RRGGBB and width is 1–50. For pip supply a and b as the top left and bottom right corners and a galleryId. Try `{"add":{"type":"pen","points":[[20,10],[40,50]]}}` as changes.
- `mark` edits a layer by id with name, hidden, opacity (0–1) or rotation (−180 to 180). Use `{"mark":{"id":"…","remove":true}}` to remove a local mark. Locked layers are protected. Layers spanning scenes cannot be removed through the API.

### Troubleshooting

HTTP 400 means invalid input, 403 means access denied and 404 indicates a missing ID. For 409 inspect `error`. Close dialogs, finish typing or exit preview for `busy` or `preview`. For `draft_open` or `protected_draft`, decide in the editor. Edits by others end the API undo sequence. Replacing the project, reloading an external version or manually undoing a table edit can end access. For `stale`, `external_change`, `check_state`, HTTP 503 or timeouts, check the window, current status and affected scenes. An action may already have succeeded. Never retry a write blindly.
