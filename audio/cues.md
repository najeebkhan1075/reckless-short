# Reckless the War Horse - soundtrack cue sheet

All sound is original: synthesized in numpy/scipy by `sfx_gen.py` / `instruments.py`, placed by `sfx.py` / `music.py`, mixed by `mix.py`.
Voice = `voice/voice.wav`, gain only (no EQ, no compression, no pitch).

## Files
| file | content |
|---|---|
| `mix.wav` | final mix, 48 kHz, stereo, 24-bit, 3,061,428 samples = 63.780 s |
| `stem_voice.wav` / `stem_music.wav` / `stem_sfx.wav` | stems at mix gain (they sum to the mix before the master limiter) |

## Master loudness (own BS.1770-4 meter)
- Integrated **-14.0 LUFS**, true peak **-1.2 dBTP**, LRA 2.7 LU, max momentary -8.8 LUFS, max short-term -11.9 LUFS
- Stems: voice -13.8 LUFS, music -24.2 LUFS, sfx -33.9 LUFS (voice gain +6.75 dB, same gain on every stem)
- Master limiter (4x oversampled look-ahead, ceiling -1.2 dBTP): max gain reduction 5.85 dB, active (>0.1 dB) on 17.07 % of samples, >0.5 dB on 7.97 %

ffmpeg ebur128 cross-check:
```
Summary:
  Integrated loudness:
    I:         -14.0 LUFS
    Threshold: -24.2 LUFS
  Loudness range:
    LRA:         2.8 LU
    Threshold: -34.2 LUFS
    LRA low:   -15.5 LUFS
    LRA high:  -12.8 LUFS
  True peak:
    Peak:       -1.2 dBFS
```

## Voice on top: per-section loudness (LUFS, integrated per stem, at mix gain)
bed = music + sfx. margin = voice - bed (integrated over the section). speech median / p10 = median and 10th percentile of the 400 ms momentary margin (voice - bed) over windows centred on spoken words.

| section (shots) | time s | voice | music | sfx | bed | margin LU | speech median LU | speech p10 LU |
|---|---|---|---|---|---|---|---|---|
| hook | 0.00-4.75 | -12.4 | -22.1 | -36.9 | -22.1 | 9.7 | 8.9 | 6.2 |
| setting | 4.75-14.11 | -13.5 | -24.0 | -31.0 | -23.3 | 9.8 | 9.0 | 3.7 |
| action | 14.11-43.76 | -13.9 | -24.1 | -36.0 | -23.8 | 9.9 | 10.5 | 4.4 |
| burst (dropout) | 43.76-45.90 | -15.6 | -48.8 | -27.3 | -27.3 | 11.7 | 13.1 | 5.8 |
| return | 45.90-50.28 | -13.6 | -25.6 | -36.2 | -25.2 | 11.6 | 11.6 | 5.9 |
| bowl | 50.28-54.72 | -13.1 | -24.6 | -29.2 | -23.8 | 10.6 | 9.7 | 3.6 |
| consequence | 54.72-59.01 | -14.1 | -24.6 | -35.2 | -24.2 | 10.1 | 9.3 | 0.1 |
| callback | 59.01-63.78 | -15.2 | -26.4 | -38.0 | -26.1 | 10.9 | 10.5 | 6.2 |

## Music map (original march, Bb major, 120 bpm: quarter note = footfall)
Music target per section, LU under the voice (after a -3 dB speech duck keyed from words.json): hook -9.5, setting -10.5, action -10.0, return -12.0, bowl -11.5, consequence -10.5, callback -11.0. Applied section gains (dB): hook -11.2, setting -9.5, action -9.3, return -10.4, bowl -10.6, consequence -7.6, callback -12.9, dropout -9.3.

Rides (music only, dB): 3.55-4.05 s -3.0, 42.90-43.70 s -4.0, 62.90-63.40 s -3.0 - so quiet sentence-final words stay on top and the band blooms in the gaps after them.

| time s | frame | music |
|---|---|---|
| 0.00 | 0 | hook: theme A1-A2 tutti, 7 whistlers, tuba/after-beats/snare; snare fill 3.0-3.95 under 'alone, in one day.' |
| 4.45 | 134 | setting: theme A1-A2 light (glock + fife, tuba on 1/3, horns on 2/4, light snare) |
| 8.40 | 252 | full band: theme A3-A4 (cymbal) under the racetrack purchase and farewell |
| 14.45 | 434 | action march: pack-saddle training, fifty-one trips, luckily (theme repeats) |
| 23.40 | 702 | warm pad Bb - Eb/Bb - Bb - F7, soft low brass, vibes over Outpost Vegas and the trips |
| 42.85 | 1286 | action: snare roll crescendo into the dead stop on wounded |
| 43.76 | 1313 | DEAD STOP on wounded - music silent as she keeps going anyway |
| 45.95 | 1378 | analogy: music-box theme A1 over the delivery-driver analogy |
| 50.35 | 1510 | promotion parade: march returns, 6 whistlers, theme A1-A4 |
| 54.65 | 1640 | brief held breath before Camp Pendleton |
| 54.80 | 1644 | Camp Pendleton: warm pad returns, honoured Marine in pastures |
| 60.85 | 1826 | callback: smallest Marine, relaxed swung version, vibes, walking pizzicato bass, brushes |
| 63.45 | 1904 | final Bb chord on heaviest load, rings out to the end |

## SFX events
Level convention: every EVENT has a naive level (LU vs the voice stem, as the event's max momentary loudness); applied = naive - 6 dB (standard mix rule) + distance/intensity offsets. BEDS are integrated loudness, not reduced. 'mix LUFS' = the event's max momentary loudness in the final mix (voice stem = -13.8 LUFS integrated).

| # | time s | frame | cue | what | naive LU | applied LU | mix LUFS | pan |
|---|---|---|---|---|---|---|---|---|
| 1 | 0.000 | 0.0 | amb_farm (bed, integrated) | mountain air: breeze over the trail (hook-setting) | -29 | -29.0 | -42.8 | +0.00 |
| 2 | 1.090 | 32.7 | bell_knock | pack shells clink as she climbs (hook) | -8 | -14.0 | -27.8 | +0.00 |
| 3 | 4.752 | 142.6 | family_murmur | racetrack murmur at Seoul | -10 | -16.0 | -30.0 | +0.00 |
| 4 | 14.112 | 423.4 | warning_clank | pack saddle fitted: buckle clank + strap rattle | -7 | -13.0 | -26.8 | +0.00 |
| 5 | 23.186 | 695.6 | exploded_hit | Outpost Vegas: distant gun thud + shell clink | -6 | -12.0 | -25.8 | +0.00 |
| 6 | 25.121 | 753.6 | doors_smash | Vegas guns firing: rolling thuds (no voices) | -5 | -11.0 | -24.8 | +0.00 |
| 7 | 31.169 | 935.1 | fall_whistle | fifty-one trips: trail whoosh + hoof thuds | -6 | -12.0 | -25.8 | +0.00 |
| 8 | 32.483 | 974.5 | cat_bell | fifty-one: small bell of the tally (gentle, far) | -16 | -22.0 | -35.8 | +0.20 |
| 9 | 40.217 | 1206.5 | release_clank | luckily: sure-footed steps, shell clink | -10 | -16.0 | -29.8 | +0.00 |
| 10 | 43.763 | 1312.9 | amb_blast (bed, integrated) | quiet rumble bed (wounded, gentle, respectful) | -18 | -18.0 | -31.8 | +0.00 |
| 11 | 43.763 | 1312.9 | house_wreck | wounded: strain whoosh + soft thud (gentle) | -5 | -11.0 | -24.8 | +0.00 |
| 12 | 43.763 | 1312.9 | impact_boom | wounded moment: soft thud, then quiet | -12 | -18.0 | -31.8 | +0.00 |
| 13 | 45.904 | 1377.1 | amb_farm2 (bed, integrated) | warm air returns (analogy-promotion-pasture-callback) | -30 | -30.0 | -43.8 | +0.00 |
| 14 | 45.904 | 1377.1 | squeeze_creak | delivery van door creak | -9 | -15.0 | -28.8 | +0.00 |
| 15 | 47.500 | 1425.0 | hands_strain | van rolls: soft whoosh + parcel creak | -10 | -16.0 | -29.8 | +0.00 |
| 16 | 50.283 | 1508.5 | empty_swell | promotion swell as chevrons appear | -10 | -16.0 | -29.8 | +0.00 |
| 17 | 51.492 | 1544.8 | empty_pop | corporal: pop + relief | -5 | -11.0 | -24.8 | +0.00 |
| 18 | 54.719 | 1641.6 | chickens_gone | pasture quiet murmur, honoured Marine | -13 | -19.0 | -33.1 | +0.00 |
| 19 | 54.719 | 1641.6 | survived_clank | retirement: quiet brass clanks | -11 | -17.0 | -30.8 | +0.00 |
| 20 | 59.012 | 1770.4 | crater_steps | pasture steps, never a horse | -16 | -22.0 | -35.8 | +0.00 |
| 21 | 59.812 | 1794.4 | theatre_step | quiet pasture step 2/3 | -16 | -22.0 | -35.8 | +0.20 |
| 22 | 60.612 | 1818.4 | theatre_step | quiet pasture step 3/3 | -16 | -22.0 | -35.8 | +0.00 |
| 23 | 62.880 | 1886.4 | final_chime | soft triangle chime on the final chord | -12 | -18.0 | -31.8 | +0.30 |
