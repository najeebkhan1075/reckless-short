# Reckless the War Horse picture/sound timeline. DUR is the measured voice.wav
# duration; every beat is anchored to words.json / sentences.json.
import json
import os
import wave

FPS = 30
_HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(_HERE)
VOICE = os.path.join(ROOT, "voice", "voice.wav")


def _voice_dur():
    with wave.open(VOICE, "rb") as w:
        return w.getnframes() / w.getframerate()


DUR = _voice_dur()                       # 63.780 s (measured)
TOTAL = int(round(DUR * FPS))
fr = lambda f: f / FPS

WORDS = json.load(open(os.path.join(ROOT, "voice", "words.json"), encoding="utf-8"))


def word_start(word, occurrence=0):
    hits = [w for w in WORDS if w["word"] == word]
    return float(hits[occurrence]["start"])


def word_end(word, occurrence=0):
    hits = [w for w in WORDS if w["word"] == word]
    return float(hits[occurrence]["end"])


# sentence starts (exact, from sentences.json) -- the reliable anchors
SENT = {0: 0.0, 1: 4.752, 2: 10.135, 3: 14.112, 4: 18.836, 5: 23.186, 6: 27.622, 7: 31.169, 8: 35.49, 9: 37.171, 10: 38.565, 11: 40.217, 12: 42.673, 13: 45.904, 14: 50.283, 15: 54.719, 16: 59.012, 17: 60.893}

# ---- anchors from the narration (words.json / sentences.json) ----
# Legacy names kept so music.py / sfx.py / mix.py need no structural changes.
HOOK_END = SENT[1]                       # Seoul racetrack
SETTING_END = SENT[3]                    # joins the platoon
HOOP = SENT[3]
SLIP = SENT[3]                           # pack saddle training
BURST = 40.217                           # Luckily
BURST_SENT = 42.673                      # Unluckily
BLAST = SENT[5]                          # Outpost Vegas
WALL = 43.763                            # wounded
GALLONS = 25.121                         # Vegas guns firing
WAVE = SENT[7]                           # fifty-one trips
TEA = 32.483                             # fifty-one
WAKE = SENT[15]                          # Camp Pendleton
SNAP = 43.763                            # wounded moment, soft thud then quiet
DIED2 = SENT[16]
LUCKILY = SENT[11]
UNLUCKY = SENT[12]
VAT = SENT[13]                           # delivery driver analogy
HOOPS = SENT[13]
STRAIN = 47.5                            # van rolls
BALLOON = SENT[14]                       # promotion
POP = 51.492                             # corporal
AFTER = SENT[15]                         # retired to Camp Pendleton
CENTURY = SENT[16]
THEATRE = SENT[16]                       # never a horse / callback
STILL = SENT[16]
END = DUR

# music dropout: dead stop on "wounded", silent as she keeps going,
# returning for the delivery-driver analogy.
QUAKE = 43.763                           # "wounded"
DROPOUT_START = QUAKE
RETURN = SENT[13]                        # delivery driver analogyCRASH = SNAP
BOWL_ANALOGY = SENT[14]
LAKE = SENT[16]

SECTIONS = [
    ("hook", 0.0, HOOK_END),
    ("setting", HOOK_END, SETTING_END),
    ("action", SETTING_END, QUAKE),
    ("dropout", QUAKE, RETURN),
    ("return", RETURN, BOWL_ANALOGY),
    ("bowl", BOWL_ANALOGY, AFTER),
    ("consequence", AFTER, LAKE),
    ("callback", LAKE, DUR),
]


def words(path):
    return json.load(open(path, encoding="utf-8"))
