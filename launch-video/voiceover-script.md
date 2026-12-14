# Yune launch film: voiceover script (ElevenLabs v3)

Format follows Claude Duet: one first-person narrator telling his own story, documentary-style, plus a few
"brain-dump" voice memos he says into his phone. No narrator over the end card.

## Narrator

**SAM**: late 20s, freelance designer. Warm, relaxed, genuine. Talks like he's telling a friend, not selling.
Slight smile in the voice. Never hypes.

- Model: **Eleven v3** (audio tags need v3 or later; v3 has no SSML `<break>`, so pauses come from tags and `...`)
- Voice: **Will** (young, relaxed, friendly). Alternates: **Liam** (articulate, young) or **Chris** (casual, down to earth).
- Stability: **Natural** (about 0.50). Creative gets too theatrical for this.
- Similarity: 0.75 · Style exaggeration: 0.20 · Speaker boost: on · Speed: 0.95
- Generate each block as a separate clip, so pauses can be timed to picture in the edit.

---

## Main VO (file 1: `sam_vo.mp3`)

**[0:01] Dawn → café, notifications pile up**
```
[quiet, reflective] I used to start every morning buried in notifications... [sighs] and this low hum of dread.
```

**[0:11] The blue line sweeps the notifications away**
```
[warmly] Now... with Yune, my mornings actually feel like mine again.
```

*(0:16 to 0:20: Yune title, no VO)*

**[0:21] "Morning, Sam!" → morning brief**
```
[calm, matter-of-fact] I get a morning brief, so I wake up knowing what needs me... and what's already handled.
```

**[0:30] Texting Ana**
```
[light, a little amused] I'm a freelance designer. So on any given day, I'm juggling clients, deadlines... [laughs softly] and, you know, a life.
```

**[0:37] Laptop, the Yune app, code**
```
[genuine] What I love is that Yune already knows what I care about. I can hand it something big... or just think out loud, and it figures out the rest.
```

**[0:51] "Coming up" card**
```
[curious, impressed] It notices things before I do. A flight, a bill... my mum's birthday.
```

**[0:59] Trips card → "Book it"**
```
[reassuring] And it never just goes ahead. Anything that books, sends or pays... waits for me. [short pause] One tap, and it's done.
```

**[1:09] Closes the laptop, golden-hour aerial**
```
[relieved, softer] Having someone keep things moving in the background... [exhales] it takes so much weight off.
```

**[1:22] Chess date with Ana**
```
[warm, quiet] It means I actually get to show up. For the work I love... [short pause] and for the people I love.
```

**[1:41] Cinema, Ana asleep on his shoulder, phone buzzes**
```
[softly, smiling] And tomorrow? [short pause] Already sorted.
```

*(1:46 to end: "Your day, handled." → Yune logo. Music only, no VO, like Duet.)*

---

## Voice memos into his phone (file 2: `sam_memos.mp3`)

Same voice, but quicker, casual and a little distracted, like he's walking and talking. Phone EQ gets added in the mix.

**[0:45] On the call: "Listening…"**
```
[casual, quick] Move my three o'clock to Thursday and tell Kenji why. [short pause] Oh, and find us a table for Friday. Ana doesn't eat mushrooms.
```

**[1:03] Optional, under the "Book it" card**
```
[casual] Yeah, book it.
```

---

## Notes

- Keep tags short and inside square brackets. They're read as performance direction, not spoken.
- If a line comes out too performed, lower Style to 0.1 or drop the emotion tag. The punctuation alone carries it.
- Plan for 2 or 3 takes per block and pick the most natural one.
- End card text stays on screen only: "Your day, handled." · Yune · "Your AI companion for email, planning and code." · "Free to start · codeply.app"
