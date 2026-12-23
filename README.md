# Map Story Shorts

Name a trip, a border or a war. Claude finds the story, writes the narration & draws the map video.

A Claude Code skill from [The Build Room](https://www.skool.com/the-build-room-3564).

![Four frames from the example: London to Mumbai around Africa, then through the Suez Canal](preview.jpg)

**[Download the zip](https://github.com/leoatfireplace/map-story-shorts/raw/main/download/fireplaceugc-map-short.zip)** or **[open the PDF guide](GUIDE.pdf)**

## Install

You need Claude Code & a paid Claude plan, Python 3.9+ and [FFmpeg](https://ffmpeg.org/download.html).

Mac or Linux

```
git clone https://github.com/leoatfireplace/map-story-shorts.git ~/.claude/skills/fireplaceugc-map-short
```

Windows (PowerShell)

```
git clone https://github.com/leoatfireplace/map-story-shorts.git "$HOME\.claude\skills\fireplaceugc-map-short"
```

No git? Download the zip, unzip it & move the `fireplaceugc-map-short` folder into `.claude/skills`.

Then run these one at a time:

```
pip install playwright
```

```
playwright install chromium
```

Restart Claude Code.

## Try it

```
Make a map short about why ships use the Suez Canal
```

```
A 30 second map video about a border that looks wrong
```

## Good to know

- Everything is drawn on your computer. No video credits.
- Country shapes are today's borders. Check older ones yourself.
- You record the voice. Leave a short pause between scenes & the cuts follow it.
- Tested on Linux with a stand-in voice track. If something breaks on Windows or Mac, open an issue with the error.
- The fonts & libraries have their own licenses, listed in `LICENSES.txt`.
- Read `SKILL.md` before you install. Do that with any skill, including this one.

## More

- Lessons & help: [The Build Room on Skool](https://www.skool.com/the-build-room-3564)
- Videos: [Leo Gabriel on YouTube](https://www.youtube.com/@leogabrielnow)
