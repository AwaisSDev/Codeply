import json, numpy as np, soundfile as sf
words = json.load(open('words.json')); lines = json.load(open('lines.json'))
SR = 48000; TOTAL = 116.7
def off(i, key):
    s = lines[i-1]['src_start']
    return [w for w in words if s - 0.05 <= w[0] <= lines[i-1]['src_end'] and key in w[2].lower()][0][0] - s
place = {1: 6.7 - off(1, 'notification'), 2: 11.0, 3: 20.8, 4: 30.4, 5: 42.0 - off(5, 'remembers'), 6: 46.5,
         7: 53.46 - off(7, 'flight'), 8: 67.5 - off(8, 'tap'), 9: 69.9, 10: 87.0 - off(10, 'people'), 11: 103.0}
place = {k: round(v, 3) for k, v in place.items()}
for i in range(1, 11):
    assert place[i] + lines[i-1]['dur'] <= place[i+1] + 0.02, (i, place[i] + lines[i-1]['dur'], place[i+1])
json.dump(place, open('place.json', 'w'))
def film(t, kind='mid'):
    inside = [L for L in lines if L['src_start'] <= t <= L['src_end']]
    if inside: L = inside[0]
    elif kind == 'start': L = min(lines, key=lambda L: abs(t - L['src_start']))
    else: L = min(lines, key=lambda L: abs(t - L['src_end']))
    t = min(max(t, L['src_start']), L['src_end'])
    return place[L['i']] + (t - L['src_start'])
chunks = [('Okay','avalanche','Okay, so… my mornings used to be a total notification avalanche.'),
 ('Then','changer','Then Yune showed up… and honestly? Game changer.'),
 ('Now','brief','Now I wake up to a morning brief.'),('What','done','What needs me… and what’s already done.'),
 ("I'm",'designer','I’m a freelance designer,'),('so','life','so I’m juggling clients, deadlines… and, you know, an actual life.'),
 ('And','me','And the best part? Yune just gets me.'),('I','forever','I mention something once… and it remembers. Like, forever.'),
 ('Even','up','Even on calls, it’s listening with me… catching every little follow-up.'),
 ('It','birthday','It spots stuff before I do. A flight. A bill. Mom’s birthday!'),
 ('And','rogue','And it never goes rogue.'),('Anything','yes','Anything that books, sends or pays waits for my yes.'),('One','done','One tap… and done.'),
 ('Honestly','lighter','Honestly? Having Yune around makes every day feel… lighter.'),
 ('More','love','More time for the work I love…'),('and','love','…and way more time for the people I love.'),
 ('And','sorted','And tomorrow? Already sorted.')]
norm = lambda s: ''.join(c for c in s.lower() if c.isalnum() or c == "'")
k = 0; caps = []
for first, last, text in chunks:
    while norm(words[k][2]) != norm(first): k += 1
    s = words[k][0]
    while not norm(words[k][2]).startswith(norm(last)): k += 1
    e = words[k][1]; k += 1
    caps.append([round(film(s, 'start') - 0.1, 2), round(film(e, 'end') + 0.25, 2), text])
for i in range(len(caps) - 1): caps[i][1] = round(min(caps[i][1], caps[i+1][0] - 0.08), 2)
json.dump(caps, open('caps.json', 'w'), ensure_ascii=False)
def rms_db(x):
    x = x[np.abs(x) > 0.01]; return 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
vo = np.zeros(int(TOTAL * SR))
for L in lines:
    y, _ = sf.read(f'line{L["i"]:02d}.wav')
    y = y * 10 ** ((-19.0 - (0.8 if L['i'] == 11 else 0) - rms_db(y)) / 20)
    st = int(place[L['i']] * SR); vo[st:st + len(y)] += y[:len(vo) - st]
sf.write('vo_main.wav', vo, SR); sf.write('vo_memo_dry.wav', np.zeros_like(vo), SR)
print(place)
for c in caps: print(c)
