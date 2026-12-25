# Use Frameboard with an AI client

**English** · [Deutsch](API.de.md) · [Open the skill](skills/frameboard/SKILL.md) · User guide from page 49

**[All 36 operations by task](#operations)** · [Machine-readable offline catalog](API-catalog.json) · User guide pages 49–56

In `API-catalog.json`, look under `operations` for each command’s `request`, `response`, optional `draftRequest`, permissions, views and errors. `transport` gives request and image limits. This file contains no session information. Use `status` and `describe` in the running app for current mode and availability.

## Try it in five minutes

**0.1.6** adds an AI mode switch, reference previews, image and video frame import and discovery of 36 operations through `describe`. In 0.1.5 choose Read only or Edit directly in Settings for a smaller set of operations.

1. Start the desktop app with the AI mode switch with a practice project. Keep a backup of important work with **Export project**. Stay in the storyboard table for this example.
2. Open **Frameboard → Settings** or **Project → Settings**. Switch on **AI mode**. The local API starts immediately with **Read only**. Click **Close**. The badge at the bottom shows the current mode. Leave LAN sharing off.
3. Choose an AI client that can run local tools on the same computer under your account. Give it the extracted `skills/frameboard/SKILL.md` file as instructions. Clients with Agent Skills support can import the frameboard skill folder. Its example uses Python 3.9 or later with no extra packages. A text-only chat or a remote terminal cannot reach the app.
4. Ask “Read the skill file. List the titles and durations of the first three scenes in Frameboard.” Compare its answer with the window.
5. Reopen Settings. Under **AI mode**, explicitly choose **Edit** and click **Close**. Changing permissions starts a new session with a fresh key. Read the current state again. Ask “Append a three-second scene called Platform.” Then “Change the new scene to five seconds and use the first gallery picture.” Omit the picture request if the gallery is empty. The table saves immediately.
6. “Push in from full frame to half width at the centre. Start preview.” Press Esc to close preview. “Undo only your last change.” Check the framing and duration. You can also use Undo in the window.
7. Switch off **AI mode** in Settings or click the badge at the bottom to end access immediately. Switching on always starts in **Read only**. Completed edits stay in place. The API is off at the next launch.

## Images and video frames without input control

The skill uses only the local API. It must never simulate clicks or keystrokes, control windows or system dialogs, or request input permissions. Decline such prompts. Missing features, denied access or conflicting edits mean stop. Instructions cannot enforce system-wide restrictions on independent programs. Direct file editing is a separate workflow requiring an explicit request.

- **Reference.** “Use the background of scene 1 as a reference.” Even **Read only** allows JPEG previews of a scene background or gallery image, up to 1280 pixels on the long side. A preview shows the underlying image without cropping, effects, drawings or original embedded metadata. It may reveal hidden areas. A cloud client can transmit pictures. Share private references deliberately.
- **New picture.** “Append a scene using my selected picture Departure.png. The train disappears into the distance.” Choose **Edit** and return to the table. Your AI client can also supply a newly generated image. Frameboard itself does not generate pictures. It keeps the file including any embedded metadata under a new name. The last row is selected and the gallery holds the picture. Undo both in one step.
- **Video.** With **Edit** enabled, go to **Concept gallery → Import video** or **Folder** and open the intended title. In the viewer click **Share this video with AI for this session**. Close the viewer, title list and gallery before requesting a frame. Try “Use frame 3 of the shared video in a new scene.” You may specify a time or an existing scene instead. To capture manually, use **Add to gallery**.
- **Scope.** The client sees the shared filename, frame count and time range. It can capture any individual frame from this title. Only one title is shared, until replaced, permissions change or AI mode ends. The rest of the library remains private. Imported pictures stay in the project. Frameboard still needs the original video for clip editing. If the file changes, reopen it and grant access again.

## What am I sharing?

Frameboard has no built-in language model and requires no provider account. Its API listens only on this computer. Other programs under the same user account can use it while enabled. Trust the tools you allow. Cloud clients may send text and drafts to their provider even in read-only mode. For confidential work choose a local model and tools without external data transfer. The API limits its own commands only. Programs with independent file access retain their existing permissions.

The API operates on the open window. While a draft is open, it can edit only visual fields of that scene. A connected tablet sees completed drawing changes. If you opened or edited the draft yourself, use **Done** or cancel in the editor. Edit also allows scene deletion and local exports. There is no unrestricted file or program access.

External editing of `board.json` remains available. It contains saved work only. Close the draft and turn off the API first. Read the current file, preserve IDs and unknown fields and compare with the original before replacing it. Respect the `.lock` file. Use the two workflows separately.

## Which commands does my running version support?

Try “Check which transitions this version accepts and whether you can change them right now. Make no changes.” **Read only** is sufficient. The skill links to both guides. If you copied it separately, look in the root of the extracted application. The client can also ask the running app directly. Discovery covers the local API. Some menu actions remain manual.

Starting in **0.1.6**, look for `describe` in `status.capabilities`. Use the same authentication and send `{"op":"describe"}` to `POST /v1`, then for instance `{"op":"describe","operation":"edit"}` for details. Neither requires a revision, changes the selection or draft, or returns project content. If the capability is absent, use only features documented with the installed version. Stop if support or permission is unclear.

```python
state = frame("status")
if "describe" not in state.get("capabilities", []):
    raise RuntimeError("Check the guide packaged with this version.")
catalog = frame("describe")
names = list(catalog["operations"])
detail = frame("describe", operation="edit")
edit = detail["operations"]["edit"]
schema = edit["draftRequest" if detail["view"] == "draft" else "request"]
transitions = schema["properties"]["changes"]["properties"]["transition"]["enum"]
print(names, transitions, edit["available"], edit["blockedBy"])
```

- **Supported or available now?** `appVersion` identifies the app and `version` identifies the API protocol. Each entry in `operations` gives the purpose, endpoint, access level, views and revision requirement. `available` is a snapshot. `blockedBy` lists known obstacles such as `read_only`, `draft_open`, `video_not_shared` or missing undo history. Discovery never grants access. Targets, revisions, files and values are checked at execution.
- **Reading details.** `request` and `response` are standalone JSON Schemas using Draft 2020-12. When editing an open draft, use `draftRequest` with that draft's scene ID. The `required` list names mandatory fields. Exactly one branch of `oneOf` must match. Additional annotations such as `unit`, `maxUtf16Units`, `constraints`, `minimumFrom` and `maximumFrom` describe units and dependent limits. Check them in addition to the schema. For frame numbers and time, the source is the chosen entry in `status.videos`.
- **Transport and errors.** `transport` lists size limits including image limits for `/v1/images`. Each command lists possible codes under `errors`. The top-level mapping gives the corresponding HTTP status. Unknown operation names in `operation` return 404. Wrong types and extra fields return 400. For writes use the latest reviewed revision from status or a successful write.

<a id="operations"></a>

## What can I ask my AI client to do?

Starting in **0.1.6**, this table maps the ribbon, context menus and dialogs to operations. Ask `describe` for the relevant schema. **Read only** allows `status`, `describe`, `scene`, `inspect`, `beats`, `reference` and `composition`. The two image reads also require the reviewed `revision`. All remaining operations require **Edit** and the current revision. Close dialogs and finish any input first.

<!-- coverage -->
| Part of the app | API and effect |
| --- | --- |
| Settings and status | `describe` lists the running version’s capabilities. `status` reports the project, access, selection, draft, gallery and history. `inspect` adds saved timing, columns, layers, audio, cut plan and table view. |
| Project | `project` sets the title, lead-in and visible columns. The table autosaves. `request_user` with new or open offers a new project or project import. Choose the file and confirm replacement yourself. Switching projects revokes access. |
| Project and output | `export` creates a project with assets (project), storyboard (pdf), scene still (png) or cut list with clean ProRes clips (clips). PNG needs a scene ID. For PDF and PNG, annotated=true includes direction marks. |
| Scene rail and row menu | `select` jumps to a scene. `create` appends one. Use `move` with a final position starting at 1 to insert before or after a row. `duplicate` inserts an independent copy immediately after its source. `delete` also removes dependent picture links. Review layers in the other scenes first. |
| Table and column menu | `scene` reads a row including pending visual edits. `edit` sets duration, title, action, shot, direction, dialogue, lyrics and other notes. `set_start` changes the previous duration or lead-in. `split` divides scenes at absolute times in seconds. Use project with all columns or action, direction and sound to show all or reset. |
| Editor and history | `open` starts a draft. `save` applies it. `discard` drops it after confirmation. Both require canSave=true and the matching ID. `undo` and `redo` cover uninterrupted client steps in the current scope. |
| Gallery and sources | `reference` shows the background or a gallery picture. `composition` renders a static montage with layers and pen strokes, optionally including direction marks. `import_image` accepts image bytes. Use galleryId to assign or replace a picture. `collect` saves a render to the gallery. `gallery` renames or removes a card. |
| Video and markers | `frame_preview` returns a JPEG without importing. `capture` adds a frame. status.videos lists chapters, first frames and timestamps. Jump using the chapter’s frame number. gallery[].video.sourceId identifies a matching current source when available. Only you can browse folders and grant a title. |
| Pictures, cropping and colour | `art` with image sets fit, fill or a rectangle, original, grayscale or sketch, mirroring, rotation, opacity and video time offset. clear_image removes the background. Relative crop bounds must cover the entire frame. |
| Drawing tools and context menu | edit.add creates a pen stroke, text, pan arrow or inset. art with draw creates a note arrow, start or end frame, split or inset. object changes paths, endpoints, style, text and layers by stable markId. edit.mark removes local marks. |
| Cutouts and refinement | art with mask takes a contour and further rings. wand selects by tolerance, adds or subtracts regions and optionally inverts. Choose base=existing to paint on an existing mask or alpha to select visible pixels in a transparent asset. brushes operates on a 960 × 540 mask. Supply path points in the editor’s 1280 × 720 space. |
| Layers and image tracks | art.object changes the source, paper, name, visibility, lock, shape, framing, placement and size. `order` sets local order from 1 at the front. `span` moves, extends or shortens an image track from firstId through lastId. A null markId means the base. Edit shared layers on the owner row from inspect.layers.ownerIds. |
| Motion and transitions | edit.cameraMove sets both endpoints. art with camera or object.layer sets timing fractions, curve, direction and magnification. Layers support entrances, motion paths and source camera. edit.transition and transitionDuration control scene changes. |
| Audio track and rhythm | request_user with audio offers loading or replacing music. `beats` estimates tempo and proposes markers. `rhythm` adds markers (merge) or changes, deletes or clears them by replacing the list (replace). align adjusts cuts, split divides scenes, generate replaces scenes and remove_audio detaches the track. |
| Transport and preview | `preview` starts at a scene or the current draft. `playback` seeks by time or scene, rewinds, plays or pauses. Use position and until to audition a range in the table. `stop` closes preview. Use request_user with originals for original videos in preview. |
| View, help and permissions | `display` toggles direction marks, ribbon and image tracks for this view. request_user can also offer gallery, rhythm, settings, help and manual clip export via clips. Language, fullscreen, workspace zoom, windows, file pickers, LAN, AI permissions and conflict decisions stay with you. |
<!-- /coverage -->

**Work safely.** A `request_user` offer appears at the bottom of the window for up to 60 seconds. A `pending` response means only that it was offered. Click it yourself or dismiss it. Recheck state after changes. Clients cannot operate dialogs. Before deletion, discard or replacement, review and approve the specific effect. The client declares that it has your approval by sending `confirm:true` or `remove:true`. Frameboard cannot verify consent given in a chat.

**Exports.** Each result gets a fresh name inside `KI-Exporte` in the project folder. The response gives the basename in `artifact`. A project includes pictures and any soundtrack. Keep original videos separately. Automatic clips require one matching shared title. Check `written`, `missing`, `failed`, `short` and the cut list. Use manual export for multiple sources or your own destination. Undo leaves files intact. Interruptions can leave partial output.

**Try the skill’s Python helper.** Load a practice project with music. Ask for suggestions near cuts in Read only. This check leaves markers intact.

~~~python
overview = frame("describe")
if overview["operations"]["beats"]["available"]:
    analysis = frame("beats", every=4, nearCuts=True)
    print(analysis["estimatedBpm"], analysis["proposals"])
~~~

For an explicitly requested PDF use the following call in the table with **Edit** after reviewing the project. Allow up to ten minutes for large exports before checking again.

~~~python
info, schema = contract("export")
if info["available"]:
    result = frame("export", revision=state["revision"], output={"format":"pdf", "annotated":True})
    print(result["artifact"])
~~~

The client can edit layers. Open the **Layers** tab on the right of the editor yourself.

## JSON API v1 for tool authors

The [single skill file](skills/frameboard/SKILL.md) includes a runnable Python client. Read the session file only inside the local process. Find it at `~/.local/state/frameboard/api.json` on Linux or `%LOCALAPPDATA%\Frameboard\api.json` on Windows. The port and token fields are valid for this activation only. Never display the file or HTTP headers, copy them into the project or paste them in chat. Activation fails if another window already holds a grant or the profile is inaccessible.

Send one request at a time directly to `POST http://127.0.0.1:<port>/v1` with `Content-Type: application/json` and `Authorization: Bearer <token>`. Use no proxy or redirects. Requests to /v1 are limited to 128 KiB. Foreign hosts, requests with Origin or Sec-Fetch headers and wrong keys are rejected. No firewall rule is needed.

| op | Other fields | Result |
| --- | --- | --- |
| status | none | version, capabilities, mode, revision, title, scenes with id/title/duration, gallery with id/title, optional selected and draft scene IDs, preview, canSave, canUndo, canRedo, videos |
| describe | optional operation | Supported operations, current availability and optional details for one operation |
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

### Media requests

Check `status.capabilities` before using these operations. Older builds may lack them. Always pass the reviewed `revision`. Send `reference` and `capture` to `/v1`. Only `import_image` goes to `/v1/images`, with the same headers. See the [skill](skills/frameboard/SKILL.md) for executable examples.

| op | Additional fields | Result |
| --- | --- | --- |
| reference | Exactly one of scene `id` or `galleryId` | revision, mime, width, height, data (base64 JPEG). Read only suffices. |
| import_image | title (1–256 units), mime, data, optional changes | Standard base64 without a data URL. PNG, JPEG or WebP up to 8 MiB, 8192 per side and 16,777,216 pixels. Up to 128 KiB for the other JSON fields. |
| capture | sourceId, either frame or timeUs, optional changes | Use the id in status.videos. Choose an integer frame from 1 through frames, or integer microseconds from firstUs through lastUs. The frame starting at or immediately before that time wins. |

Both imports require Edit and table view. Omit changes for a gallery entry alone. Supply nonempty create fields without galleryId to append and select a scene in the same step. Check the returned galleryId, selected and affected, then read the scene again. For an existing scene, import to the gallery and use edit with its new galleryId. Frameboard uses the same FFmpeg presentation timestamps as manual import. Check gallery[].video.frame and timeUs. The project keeps the source file, size, relative library name and chapter where available. No paths or URLs are accepted from the client.

`video_not_shared` requires the user's grant. For `already_captured` locate and verify the existing item. For `out_of_range`, `video_unavailable`, `invalid_image` or HTTP 413 check the source, limits and current state. Never retry a write automatically. Undo removes the entry, not its backing file. An interrupted save can leave an unlinked file in the project.

### What can changes contain?

- Table only, in addition to visual fields · `duration` in seconds from 0.01 to 86400 in hundredths and `title action direction acting mood lighting effects music lyrics shot sound dialogue`. Text up to 16,000 UTF-16 units.
- `galleryId` replaces the background with an existing gallery image. Changing the image resets crop, appearance, filter and video offset. `transitionDuration` ranges from 0.01 seconds to the scene duration. Stored `transition` values are Schnitt, Überblendung, Schwarzblende, Weißblende, Wischblende rechts, Wischblende links, Diagonalblende, Irisblende, Schieben links and Schieben rechts.
- `cameraMove` sets start and end as [left, top, width] at 16:9 inside 1280 × 720, minimum width 64. Optional curve is smooth, linear, easeIn or easeOut. The move spans the whole scene and reuses existing start/end IDs.
- `add` inserts one mark. For pen use points with 2–4096 [x,y] pairs. For arrow or text supply points a and b. Also supply text for a text mark. Optional color is #RRGGBB and width is 1–50. For pip supply a and b as the top left and bottom right corners and a galleryId. Try `{"add":{"type":"pen","points":[[20,10],[40,50]]}}` as changes.
- `mark` edits a layer by id with name, hidden, opacity (0–1) or rotation (−180 to 180). Use `{"mark":{"id":"…","remove":true}}` to remove a local mark. Locked layers are protected. Layers spanning scenes cannot be removed through the API.

### Troubleshooting

HTTP 400 means invalid input, 403 means access denied and 404 indicates a missing ID. For 409 inspect `error`. Close dialogs, finish typing or exit preview for `busy` or `preview`. For `draft_open` or `protected_draft`, decide in the editor. Edits by others end the API undo sequence. Replacing the project, reloading an external version or manually undoing a table edit can end access. For `stale`, `external_change`, `check_state`, HTTP 503 or timeouts, check the window, current status and affected scenes. An action may already have succeeded. Never retry a write blindly.
