# Yune launch film

Final cut: 1:57, 1080p, 60 fps. Narration and music are mixed in.

- `voiceover-script.md`: ElevenLabs script (Sam, first person, Duet-style)
- `remotion/`: the film as a Remotion project (shots, the Yune trail, homepage cards, captions, end card)
- `pipeline/`:
  - `prep.py`: trims and grades shots
  - `interp60.py`: RIFE 24→60 fps (Kaggle GPU)
  - `comp4.py`: green-screen laptop composite (screen solved as a rigid 16:10 plane through the lens, so it never stretches)
  - `build_vo.py`: places VO lines on picture and builds the captions from word timings
  - `mix.py`: music bed, ducking under the VO, loudness
  - `render60.sh`: chunked 60 fps render plus audio mux

Footage: Mixkit free stock (café, chess and cinema series, plus aerials).
Music: "Swings and Slides" by Ahjay Stelino (Mixkit free license).
UI, bots and copy: from the Yune homepage.

Media files are not committed. Shots go in `remotion/public/shots60/` and the mix in the audio folder.
