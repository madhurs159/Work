"""Upload the next item of queue.json not yet on YouTube (long videos and Shorts alike).
usage: python post_yt.py [--dry]     env: YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN
Records file -> video id in yt.json; the workflow commits queue.json back."""
import json, os, sys
from pathlib import Path
import requests

Q = Path(__file__).with_name("queue.json"); ROOT = Path(__file__).resolve().parent.parent
Y = Path(__file__).with_name("yt.json")   # own file, so it never conflicts with the Meta bot's commits to queue.json
import os; KIND = os.environ.get("KIND") or "reel"   # reel or fbvideo (the long video)
q = json.loads(Q.read_text()); done = json.loads(Y.read_text()) if Y.exists() else {}
item = next((i for i in q["items"] if i["file"] not in done and i["kind"] == KIND), None)
if not item: print("queue empty"); sys.exit(0)
short = item["kind"] == "reel"; f = ROOT / item["file"]
title = (item.get("title") or item["caption"].split("·")[0].strip())[:90] + (" #Shorts" if short else "")
desc = item["caption"] + "\n\nहर हफ़्ते एक नई डरावनी कहानी। सब्सक्राइब करें 🔔\n\n" + q["tags"].replace("#reels", "#shorts")
print("next:", item["file"], "|", title)
if "--dry" in sys.argv: sys.exit(0)

tok = requests.post("https://oauth2.googleapis.com/token", data={"client_id": os.environ["YT_CLIENT_ID"],
    "client_secret": os.environ["YT_CLIENT_SECRET"], "refresh_token": os.environ["YT_REFRESH_TOKEN"],
    "grant_type": "refresh_token"}).json()
if "access_token" not in tok: sys.exit(f"token error: {tok}")
H = {"Authorization": f"Bearer {tok['access_token']}"}
meta = {"snippet": {"title": title, "description": desc, "categoryId": "24", "defaultLanguage": "hi",
                    "defaultAudioLanguage": "hi", "tags": [t.lstrip("#") for t in q["tags"].split()]},
        "status": {"privacyStatus": "public", "selfDeclaredMadeForKids": False}}
r = requests.post("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
                  headers={**H, "X-Upload-Content-Type": "video/mp4"}, json=meta)
if r.status_code >= 400: sys.exit(f"init {r.status_code} {r.text}")
with open(f, "rb") as fh:
    u = requests.put(r.headers["Location"], headers={**H, "Content-Type": "video/mp4"}, data=fh, timeout=3600)
if u.status_code >= 400: sys.exit(f"upload {u.status_code} {u.text}")
v = u.json(); print("youtube:", v["id"], v["status"].get("privacyStatus"))
if item.get("thumb"):   # custom thumbnails need a phone-verified channel; a failure here does not undo the upload
    t = requests.post(f"https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId={v['id']}",
                      headers={**H, "Content-Type": "image/jpeg"}, data=(ROOT / item["thumb"]).read_bytes())
    print("thumbnail:", t.status_code, "" if t.ok else t.text[:300])
done[item["file"]] = v["id"]; Y.write_text(json.dumps(done, indent=1) + "\n")
