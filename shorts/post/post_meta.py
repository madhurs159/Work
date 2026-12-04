"""Post the next unposted item of queue.json to Instagram (Reels) and the Facebook Page.
usage: python post_meta.py [--dry]      env: META_PAGE_TOKEN (a never-expiring Page access token)
reel    -> Instagram Reel + Facebook Reel     fbvideo -> Facebook Page video (16:9 full episode)
Marks the item "done" in queue.json; the workflow commits that back."""
import json, os, sys, time
from pathlib import Path
import requests

G = "https://graph.facebook.com/v27.0"; RU = "https://rupload.facebook.com"
Q = Path(__file__).with_name("queue.json"); ROOT = Path(__file__).resolve().parent.parent
import os; KIND = os.environ.get("KIND") or "reel"   # reel or fbvideo (the long video)
q = json.loads(Q.read_text())
if KIND == "repost":   # Facebook only: reels first posted while the app was in development mode (seen by nobody)
    item = next((i for i in q["items"] if i.get("done") and i["kind"] == "reel" and i.get("repost") and "fb2" not in i["ids"]), None)
else: item = next((i for i in q["items"] if not i.get("done") and i["kind"] == KIND), None)
if not item: print("queue empty"); sys.exit(0)
f = ROOT / item["file"]; text = item["caption"] + "\n\n" + q["tags"]
print("next:", item["file"], item["kind"])
if "--dry" in sys.argv: sys.exit(0)
TOK = os.environ["META_PAGE_TOKEN"]


def ok(r):
    if r.status_code >= 400: sys.exit(f"{r.request.method} {r.url.split('?')[0]} -> {r.status_code} {r.text}")
    return r.json()

page = ok(requests.get(f"{G}/me", params={"fields": "id,name,instagram_business_account", "access_token": TOK}))
PID = page["id"]; IG = (page.get("instagram_business_account") or {}).get("id")
print("page:", page["name"], "| instagram:", IG or "not linked")
data = f.read_bytes(); hdr = {"Authorization": f"OAuth {TOK}", "offset": "0", "file_size": str(len(data))}
res = item.setdefault("ids", {})
RAW = "https://raw.githubusercontent.com/madhurs159/Work/main/shorts/" + item["file"]   # repo is public: Instagram fetches the file itself
def save(): Q.write_text(json.dumps(q, ensure_ascii=False, indent=1) + "\n")

if KIND == "repost":
    v = ok(requests.post(f"{G}/{PID}/video_reels", data={"upload_phase": "start", "access_token": TOK}))
    ok(requests.post(f"{RU}/video-upload/v27.0/{v['video_id']}", headers=hdr, data=data))
    ok(requests.post(f"{G}/{PID}/video_reels", data={"upload_phase": "finish", "video_id": v["video_id"],
        "video_state": "PUBLISHED", "description": text, "access_token": TOK}))
    res["fb2"] = v["video_id"]; save(); print("facebook reel (repost):", v["video_id"]); sys.exit(0)
elif item["kind"] == "reel":
    # Facebook Reel
    if "fb" not in res:
      v = ok(requests.post(f"{G}/{PID}/video_reels", data={"upload_phase": "start", "access_token": TOK}))
      ok(requests.post(f"{RU}/video-upload/v27.0/{v['video_id']}", headers=hdr, data=data))
      ok(requests.post(f"{G}/{PID}/video_reels", data={"upload_phase": "finish", "video_id": v["video_id"],
          "video_state": "PUBLISHED", "description": text, "access_token": TOK}))
      res["fb"] = v["video_id"]; save(); print("facebook reel:", v["video_id"])
    # Instagram Reel
    if IG and "ig" not in res:
        c = ok(requests.post(f"{G}/{IG}/media", data={"media_type": "REELS", "video_url": RAW, "thumb_offset": 1500,
            "caption": text, "share_to_feed": "true", "access_token": TOK}))
        for _ in range(60):
            s = ok(requests.get(f"{G}/{c['id']}", params={"fields": "status_code,status", "access_token": TOK}))
            if s["status_code"] == "FINISHED": break
            if s["status_code"] in ("ERROR", "EXPIRED"): sys.exit(f"instagram processing failed: {s}")
            time.sleep(10)
        m = ok(requests.post(f"{G}/{IG}/media_publish", data={"creation_id": c["id"], "access_token": TOK}))
        res["ig"] = m["id"]; save(); print("instagram reel:", m["id"])
else:
    with open(f, "rb") as fh:
        v = ok(requests.post(f"https://graph-video.facebook.com/v27.0/{PID}/videos", files={"source": fh},
            data={"title": item["title"], "description": text, "access_token": TOK}, timeout=1800))
    res["fb"] = v["id"]; print("facebook video:", v["id"])

item["done"] = time.strftime("%Y-%m-%d"); save()
