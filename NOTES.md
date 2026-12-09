# Reckless the War Horse — build notes
- Queue 5 #11. Duplicate check passed (task brief). Facts: Mongolian
  mare bought Oct 1952 for $250 at a Seoul racetrack from a stable boy
  who needed money for his sister's artificial leg; Recoilless Rifle
  Platoon, 5th Marines; Outpost Vegas 26-28 Mar 1953, 51 solo trips
  in one day, 386 rounds, over 9,000 lb, over 35 miles, wounded twice
  and kept going; corporal 1953, sergeant 1954, staff sergeant 1959;
  retired Camp Pendleton 1960, died 13 May 1968. Respectful: bandage
  only, no enemy shown, no death jokes.
- Script 207 words, delivery-driver analogy. Voice avocado_v2:vdc_3756
  speed 135, 63.780 s, 1913 frames @30fps, words.json scale 0.9687,
  anchors hand-checked (see voice/VOICE_NOTES.md).
- Scaffold: squalus-short copied excluding .git/node_modules/out/tmp/
  stills/audio cache+wavs/voice wavs; node_modules symlinked to
  squalus for local work (gitignored). Bridge look/post unchanged:
  day az75/el48, golden az6/el7 (sun overrides removed), ink #030303,
  plum #241726, grain OFF, no captions, English. New world/cast/story:
  3D chestnut mare (animated legs/head/tail, pack saddle with shells,
  dress blanket with sequential gold chevrons, bandage), mountain
  trail with route flags/tally stones, Seoul racetrack + money crate,
  stable yard + artificial leg on table, Marine camp tents, recoilless
  rifle with muzzle flash, stuck truck, shell pyramid, delivery van
  street analogy, pasture/barn/bunting/confetti, US flag. 15 shots,
  flash f143, kicks Vegas guns 25.12 / wounded 43.76. Music dead stop
  on "wounded" (43.763) returning at the analogy.
- Audio: mix.py full render, mix.wav -14.0 LUFS / TP -1.2 dBTP
  (ffmpeg ebur128 verified), music +3 standard section targets ducked
  under speech, SFX -6, cues.md written. Exact length 63.780 s,
  48 kHz stereo 24-bit.
- tsc clean. Stills inspected all 15 shots (x_ round) + fix rounds
  (y_/z_): mane/tail zigzag replaced with single strip/tapered tail,
  horse scaled 0.82 and lightened chestnut, blaze shrunk, cast
  enlarged and moved inboard, cameras lowered/closer to cut empty
  foreground, neon grass muted, foreground rocks/tally moved behind
  trail, gun/truck/pyramid repositioned and rescaled, shot-9 horse
  un-sunk, van windshield added + rescaled, chevrons rebuilt as gold
  ^ marks appearing one per promotion, dress blanket brightened,
  hay bales shrunk, dust softened. 5-frame env-mode 2K jpeg test
  verified: frames 0-4 at 1440x2560 in remotion/out/frames/%05d.jpeg.
- Workflow ~/workspace/reckless-workflow-render.yml: env-mode
  CHUNK_START/CHUNK_END/SCALE=1.3333, 20 chunks 0-95 ... 1818-1912
  (1913 frames), %05d.jpeg, ffmpeg in BOTH render and stitch steps,
  image2 -framerate 30 before -i, explicit -map 0:v:0 -map 1:a:0,
  no -shortest, frame backup artifacts before encode, exact
  frame-count verify (ffprobe | tr -dc '0-9'), stitch+QA. GitHub is
  render platform. Repo najeebkhan1075/reckless-short pushed WITHOUT
  workflow files (token has no workflow scope; add workflow via
  GitHub web UI, trigger, watchman). NOT triggered by builder.
- On finish verify exactly 1913 frames, 1440x2560, 30fps, ending,
  blackdetect; save out/reckless/video.mp4; Release v1.0; numbered
  delivery + Drive "3D 2k shorts" + title/hashtags (parent assigns
  number/platform).
