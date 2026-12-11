# Project: automated Hindi story YouTube channel

Read this first in every session. The owner should not have to repeat any of it.

## How to work with the owner
- Writes Hinglish. Reply in short Hinglish. No long explanations, no politeness padding — act, then report briefly.
- **Zero money**: never use a paid tool or API. No Higgsfield. No ElevenLabs (credential request was declined — don't ask again).
- Low on tokens: avoid subagents and long reads; renders and voice generation cost no tokens.
- Review scripts/stories yourself as director and script writer. Ask the owner's opinion only on finished videos.
- Never ask for secrets in chat. Keys go in GitHub Actions secrets or the environment's network secrets.
- Don't run third-party setup scripts.

## Decisions already made
- Niche: Hindi suspense / horror storytelling.
- Visual style: 80s cel anime, drawn in code (`shorts/opuscar/cel-anime-80s/`).
- Voice: OmniVoice, narrator "voice A" (`shorts/voice_samples/narrator_A.wav`), heavy voice, directed delivery (`shorts/voice_ov.py`).
- Formats: long video 16:9, 5–6 min (~700 Hindi words); 7 vertical Shorts cut from it; same Shorts go to Instagram Reels.
- Posting: Instagram + Facebook built: `.github/workflows/post-meta.yml` posts from `shorts/post/queue.json`: 2 reels a day (12:43/13:17 and 19:13/19:47 IST; FB re-posts of old reels stopped 11 Dec) and the long video (kind fbvideo) on Wednesday and Sunday (18:13/18:47); `KIND` picks reel or fbvideo (fired by `.github/workflows/scheduler.yml`, a self-restarting timer, because GitHub cron skipped slots) (needs secret `META_PAGE_TOKEN`; add new reels to the queue). YouTube: `.github/workflows/post-yt.yml` + `shorts/post/post_yt.py`, same queue (secrets `YT_CLIENT_ID`, `YT_CLIENT_SECRET`, `YT_REFRESH_TOKEN`). Channel name "आधी रात की कहानियाँ", art in `shorts/channel/`.

## Episodes (scheduled task, 3 am IST Tuesday and Saturday, so 2 long videos a week; fires into the owner's main session: fresh sessions had no push access)
A new episode `long<N>` each run, end to end, unattended: write + self-review the story (~700 words, new premise, not a repeat),
`bash shorts/setup.sh` first in a fresh container, then the pipeline below. Voice: run detached with `setsid nohup`
(the clip cache in `<ep>/cache/` resumes a killed run). Cut 7 shorts (2 reels a day × 3.5 days), append them then the long video (with `thumb`) to `shorts/post/queue.json`,
commit and push to the session branch AND to `main` (workflows run from main). Keep film.html lean: reuse long2's helpers/characters.
**Look from long6 on (owner asked, 10 Dec):** low-key lamp-lit tone like the "Kahani Didi" reels: add `<script src="../opuscar/cel-anime-80s/tone.js"></script>` after the film script; every shot returns `light: [x, y]` (0..1, where its one warm light is: lamp, chulha, radio, phone) so the pool and orange rim light come from it. Desi faces: pass `desi: { stubble: 1, mush: 1, eye: .8 }` to `head()` for grown men (stubble = smooth soft jaw shadow; owner disliked dotted stubble, never use dots) (no stubble/moustache for kids and women, `eye: .85`). Desi settings: village homes, chulha, lantern, cot.

## Pipeline (`shorts/`)
1. `<ep>/lines.json` — script lines (id, who, say).
2. `python voice_ov.py <ep>` → `voice.wav` + `timings.json` (CPU, slow: ~1.5 h for 4 min).
3. `python3 audio.py <ep> unused dark` → `mix.wav` (music + SFX).
4. `<ep>/film.html` — one shot per line; `node render.js <ep> --size 1920x1080` → `final.mp4`.
5. `node cut_reels.js <ep>` (reads `<ep>/reels.json`) → vertical shorts `<ep>/shorts/short1..7.mp4`. **Reel format (owner, 11 Dec, views were falling):** every reel a complete standalone mini-story, 25–40 s: hook segment first (the scariest line), then setup, then payoff/twist; built from several line ranges (`segs`). No "भाग n/7". Caption: `<hook> · <title> | पूरी कहानी चैनल पर`.
6. `node thumb.js <ep> "<line1>" "<line2>" [focusX%] [bgWidth]` → `<ep>/thumb.jpg` (bg = a frame saved as `<ep>/thumb_bg.jpg`); set `thumb` on the long item in `post/queue.json`.

Keep videos under 100 MB (GitHub limit) and H.264 level 4.0 (`-preset medium`) so phones play them.
Episode 1 is `shorts/long1/` ("आख़िरी बस", 4:11).

## Skills in this repo (`.claude/skills/`)
- `paint-mv`, `paint-mv-storyboard`, `paint-mv-animate`, `paint-mv-render` — song/narration + lyrics → watercolour video.
  The drawing engine is not included: it is fetched from `JohnHeibel/PDoomVideo` (no licence), which needs the owner to
  give the session access to that repository. It also uses one subagent per chapter, so it is token-heavy.
