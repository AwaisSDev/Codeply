# Yune launch film

Final cut: 1:55, 1080p, 60 fps. Narration and music are mixed in.

- `voiceover-script.md`: ElevenLabs script (Sam, first person, Duet-style)
- `remotion/`: the film as a Remotion project (shots, the Yune trail, homepage cards, captions, end card)
- `pipeline/`:
  - `prep.py`: trims and grades shots
  - `interp60.py`: RIFE 24→60 fps (Kaggle GPU)
  - `comp2.py`: green-screen laptop composite (edge-fitted, temporally smoothed)
  - `mix.py`: music bed, ducking under the VO, loudness
  - `render60.sh`: chunked 60 fps render plus audio mux

Footage: Mixkit free stock (café, chess and cinema series, plus aerials).
Music: "Miles Away" by Eugenio Mininni (Mixkit free license).
UI, bots and copy: from the Yune homepage.

Media files are not committed. Shots go in `remotion/public/shots60/` and the mix in the audio folder.
