import json, numpy as np, soundfile as sf
words = json.load(open('words.json')); lines = json.load(open('lines.json'))
SR = 48000; TOTAL = 118.2
off = lambda i, key: [w for w in words if lines[i-1]['src_start'] - 0.05 <= w[0] <= lines[i-1]['src_end'] and key in w[2].lower()][0][0] - lines[i-1]['src_start']
place = {1: 6.7 - off(1, 'notifications'), 2: 11.0, 3: 20.8, 4: 30.3, 5: 38.0, 6: 46.8, 7: 53.3,
         8: 69.0 - off(8, 'tap'), 9: 71.4, 10: 88.6 - off(10, 'people'), 11: 104.5}
place = {k: round(v, 3) for k, v in place.items()}
for i in range(1, 11):
    assert place[i] + lines[i-1]['dur'] <= place[i+1] + 0.02, (i, place[i] + lines[i-1]['dur'], place[i+1])
json.dump(place, open('place.json', 'w'))
def film(t):
    for L in lines:
        if L['src_start'] - 0.2 <= t <= L['src_end'] + 0.2: return place[L['i']] + (t - L['src_start'])
chunks = [('I','dread','I used to start every morning buried in notifications… and this low hum of dread.'),
 ('Now','again','Now… with Yune, my mornings actually feel like mine again.'),
 ('I','me','I get a morning brief, so I wake up knowing what needs me…'),('and','handled','…and what’s already handled.'),
 ("I'm",'designer','I’m a freelance designer.'),('so','life','So on any given day, I’m juggling clients, deadlines… and, you know, a life.'),
 ('What','about','What I love is that Yune already knows what I care about.'),('I','rest','I can hand it something big… or just think out loud, and it figures out the rest.'),
 ('Move','why','“Move my three o’clock to Thursday and tell Kenji why.'),('Oh','mushrooms','Oh, and find us a table for Friday. Ana doesn’t eat mushrooms.”'),
 ('It','birthday','It notices things before I do. A flight, a bill… my mom’s birthday.'),
 ('And','ahead','And it never just goes ahead.'),('Anything','me','Anything that books, sends or pays… waits for me.'),('One','done','One tap, and it’s done.'),
 ('Having','off','Having someone keep things moving in the background… it takes so much weight off.'),
 ('It','up','It means I actually get to show up…'),('for','love','…for the work I love,'),('and','love','and for the people I love.'),
 ('And','sorted','And tomorrow? Already sorted.')]
norm = lambda s: ''.join(c for c in s.lower() if c.isalnum() or c == "'")
k = 0; caps = []
for first, last, text in chunks:
    while norm(words[k][2]) != norm(first): k += 1
    s = words[k][0]
    while norm(words[k][2]) != norm(last): k += 1
    e = words[k][1]; k += 1
    caps.append([round(film(s) - 0.1, 2), round(film(e) + 0.25, 2), text])
for i in range(len(caps) - 1): caps[i][1] = round(min(caps[i][1], caps[i+1][0] - 0.08), 2)
json.dump(caps, open('caps.json', 'w'), ensure_ascii=False)
def rms_db(x):
    x = x[np.abs(x) > 0.01]; return 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)
main = np.zeros(int(TOTAL * SR)); memo = np.zeros(int(TOTAL * SR))
for L in lines:
    y, _ = sf.read(f'line{L["i"]:02d}.wav')
    y = y * 10 ** ((-19.0 - (1.2 if L['i'] in (10, 11) else 0) - rms_db(y)) / 20)
    st = int(place[L['i']] * SR); dst = memo if L['i'] == 6 else main
    dst[st:st + len(y)] += y[:len(dst) - st]
sf.write('vo_main.wav', main, SR); sf.write('vo_memo_dry.wav', memo, SR)
print(place)
for c in caps: print(c)
