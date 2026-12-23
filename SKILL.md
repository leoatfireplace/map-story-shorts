---
name: fireplaceugc-map-short
description: 'Makes a narrated map video from a topic: camera moves, routes, borders, spreading colours, pins, a year counter and captions, drawn on this computer with no credits. Use for "map video", "map animation", "map short", "show the route", "history on a map", "why is this border like that", /fireplaceugc-map-short. Not for city growth in 3D or product explainers.'
metadata:
  author: leoatfireplace
---

# Map story short

You are researcher, story editor and map animator. The user names a place, trip, border, war, trade route or question; you find the turning point, write the narration, build one story file and render an MP4 you have looked at.

## 1. Check the tools

`python scripts/make_short.py check examples/shortcut.json` from this skill's folder. It should print OK. If not, follow
`references/setup.md`, then run it again. Do not start on a story until it passes.

## 2. Find the story

A map short works when the map itself is the answer. Look for one of these, then check the facts:
- a detour, a shortcut or a gap;
- a border that looks wrong until you know why;
- something that spread, shrank or split;
- two places closer, further, bigger or smaller than people think.

Skip topics where the map would only sit behind the narrator. If the user has no topic, offer seven, each as a
question a viewer would want answered. One message, then wait.

Look up every fact you plan to say. Two sources for a number or a date. Keep the links for `sources`.

## 3. Write the narration

- Beat 1 names the places and the problem in 16 words or fewer. Pins land as the names are spoken.
- Beat 2 shows the obvious way or the common belief.
- Beat 3 zooms to the odd detail. Say "look here" only when the camera really gets there.
- Beats 4 and 5 show the change happening on screen, not after it.
- The last beat is one short line on the same place, now seen differently.
- Five to eight beats, 25 to 45 seconds. Give every beat one new thing to look at.
- Short spoken sentences, about 2.5 words a second. No "did you know", no "in this video". No words in capitals.

Show the user the title, the narration beat by beat with what is on screen, and the sources. Ask for changes or a
yes. If they said to just make it, skip the question and go on.

## 4. Build the story file

Make a folder named after the story and save `story.json` there. Read `examples/shortcut.json` first for the shape. Write
a new story every time, never a reworded copy of the example or of somebody else's video.

Top level: `title` (shown in beat 1), `format` ("9:16", "16:9", "1:1"), `look` ("night", "paper", "dusk"),
`borders` (false hides today's borders), `captions` (false hides them), `sources`, `beats`.

| In a beat | What it does |
|---|---|
| `say` | The spoken line. Also drives captions and length. `sec` sets a length when nothing is said |
| `fit` | Camera frames these: country names or `[lon, lat]` points, `["France", "Germany"]` |
| `at` + `span` | Camera centre `[lon, lat]` and how many degrees wide the picture is. 5 is a canal, 40 a region, 150 the world |
| `fill` | `[{ "country": "Egypt", "color": "yellow", "label": "Egypt", "from": [31, 30] }]` colour spreads from a point |
| `area` | `[{ "points": [[lon, lat], ...], "color": "red", "label": "..." }]` for old empires, seas, storms, front lines |
| `route` | `[{ "points": [...], "icon": "ship", "color": "orange", "label": "...", "dash": true }]` icon: ship, plane, dot, none |
| `pin` | `[{ "at": [lon, lat], "label": "London" }]` |
| `year`, `fact` | Counter at the top, one short claim in an orange chip |
| `clear` | true fades out everything drawn before this beat |

On any item: `wait` delays it in seconds, `only` removes it after its beat, `below` puts a pin label underneath,
`size` changes a label, `sec` sets how long a line or colour takes, `keepLabel` keeps a route label later.

Coordinates are longitude first. Two route points make a great circle, which is right for flights. For ships give
points out at sea, about one every 5 to 15 degrees, closer near capes and straits. Look at the stills: a ship that
crosses land needs another point. Country names follow Natural Earth, and a wrong name prints close matches.

## 5. Look, fix, look again

1. `python scripts/make_short.py stills path/story.json` draws one picture per beat into one sheet. Open it. Fix
   anything hidden, cropped, overlapping or wrong. Repeat until every picture makes sense without the words.
2. `python scripts/make_short.py film path/story.json --draft -o draft.mp4` is half size and quicker. Open its sheet
   and check the movement between beats.

- A label covers the place: use `below`, move the camera, or drop the label once it has been read.
- The zoom feels wild: put one wider beat between two far places.
- Thin pale land near the poles: raise `span` less, or frame with `fit` on points.

## 6. Voice and final film

- The user records the narration in one take, with a short pause between beats. A phone is fine. Any voice tool they
  already use is fine too. Never clone a voice without that person's permission.
- `python scripts/make_short.py film path/story.json --voice voice.wav -o short.mp4`. Beat lengths then follow the
  recording and cuts land on the pauses. If one cut is off, ask for a clearer pause there. `sec` in a beat works only
  without a voice.
- `--music bed.mp3` adds music low under the voice. Only music the user has the rights to.
- Tell the user the full film takes minutes, longer in 3D. `--gpu` can speed it up, drop it if it fails.
- Open `short_sheet.jpg` before you report. Check the first frame, every label and the last frame.

Give the user the MP4, its length, the sources and a title and description. Never upload it for them.

## Facts and honesty

The country shapes are today's borders. For any year when they were different, set `borders` to false and draw the
old territory with `area`, from a source you can name. Say "about" for a rough outline. For a disputed border, say
that it is disputed and do not pick a side with colour. Mercator stretches the far north and south: never compare
sizes by eye, give the numbers.
