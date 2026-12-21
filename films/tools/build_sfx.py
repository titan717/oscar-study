import sys
sys.path.insert(0, '/home/user/.perplexity/skills/sound-effects/scripts')
from sfxkit import *
W = {'room': {'size': 0.6, 'decay': 0.5, 'mix': 0.12}}
sounds = [
  sound('tok', 'foley', 'A door nudged near its hinge: a dull wooden knock that goes nowhere.', [
      modal(0, 0.25, 170, 3, modes=6, hardness=0.4, gain=-4), thump(0.0, 140, 70, 0.18, gain=-10), crack(0, gain=-18, cutoff=1800)], chain=W, variants=1),
  sound('swing', 'foley', 'A door swinging wide: air moving past and a short creak of the hinge.', [
      whoosh(0, 1.1, 180, 900, gain=-6, q=1.2, peak=0.45),
      fm(0.05, 0.5, [[0, 420], [0.25, 520], [0.5, 470]], ratio=2.01, index=[[0, 3.0], [0.5, 1.2]], env=clip(0.5, 0.06, 0.2), gain=-26, filt=bp(900, 2))], chain=W, variants=1),
  sound('tick', 'ui', 'A pencil mark appearing: one soft dry tick.', [
      crack(0, gain=-10, cutoff=3200, length=0.006), modal(0, 0.06, 1800, 2, modes=3, hardness=0.5, gain=-18)], variants=1),
  sound('pop', 'ui', 'A label landing: a round, soft pop with a little pitch.', [
      tone(0, 0.12, [[0, 520], [0.12, 760]], env=decay(0.12), gain=-8), noise(0, 0.03, 'pink', env=decay(0.03), filt=bp(2500, 1), gain=-22)], variants=1),
  sound('stamp', 'impact', 'A rubber stamp on paper over a desk: thump, slap of paper.', [
      thump(0, 160, 55, 0.22, gain=-4), noise(0, 0.07, 'pink', env=decay(0.07), filt=bp(1400, 0.8), gain=-10), crack(0, gain=-14, cutoff=2200)],
      chain={'room': {'size': 0.5, 'decay': 0.4, 'mix': 0.1}}, variants=1),
  sound('shuffle', 'foley', 'A stack of exam papers sliding into place.', [
      noise(0, 0.5, 'pink', env=clip(0.5, 0.05, 0.3), filt=bp(3000, 0.7), gain=-12), noise(0.25, 0.3, 'pink', env=decay(0.3), filt=bp(2000, 0.9), gain=-14)], variants=1),
  sound('whoosh', 'foley', 'A soft air swish for a push or an arrow arriving.', [whoosh(0, 0.6, 250, 1400, gain=-8, q=1.4, peak=0.55)], variants=1),
  sound('chime', 'ui', 'A warm glass bell for an answer worked out.', [
      modal(0, 1.6, 1175, 300, modes=5, hardness=0.5, gain=-8), modal(0.07, 1.6, 1760, 300, modes=4, hardness=0.4, gain=-12)],
      chain={'room': {'size': 1.0, 'decay': 1.2, 'mix': 0.25}}, variants=1),
  sound('ratchet', 'foley', 'A spanner turning a nut: a run of small metal clicks.', [
      modal(i * 0.16, 0.08, 2300, 10, modes=4, hardness=0.9, gain=-12) for i in range(8)] + [thump(1.3, 120, 70, 0.12, gain=-14)], variants=1),
  sound('creak', 'foley', 'A wooden plank tilting on its fulcrum: a slow, low creak.', [
      fm(0, 1.2, [[0, 180], [0.6, 220], [1.2, 160]], ratio=1.5, index=[[0, 4.0], [1.2, 2.0]], env=clip(1.2, 0.2, 0.5), gain=-20, filt=bp(700, 1.5)),
      noise(0, 1.2, 'brown', env=clip(1.2, 0.2, 0.5), filt=lp(400), gain=-24)], chain=W, variants=1),
  sound('settle', 'impact', 'A seesaw coming level: a dull wooden bump.', [thump(0, 120, 60, 0.3, gain=-6), modal(0, 0.3, 140, 3, modes=5, hardness=0.3, gain=-12)], chain=W, variants=1),
  sound('groan', 'foley', 'A long lever bending under the weight of the Earth: a deep groan.', [
      fm(0, 2.6, [[0, 70], [1.3, 82], [2.6, 64]], ratio=1.41, index=[[0, 2.5], [2.6, 1.0]], env=clip(2.6, 0.6, 1.0), gain=-12, filt=lp(600)),
      rumble(0, 160, 2.6, gain=-14, attack=0.5)], chain={'room': {'size': 1.6, 'decay': 1.8, 'mix': 0.3}}, variants=1),
  sound('night', 'ambience', 'A still night on a hill: soft wind and air.', [wind(0, 16, band_hz=160, turbulence=0.12, gust_hz=0.1, gain=-10)],
      use='loop', loop={'seconds': 16}, channels=2, variants=1),
  sound('endbell', 'ui', 'The end card: a gentle two-note bell rising a fifth.', [
      modal(0, 2.2, 880, 360, modes=5, hardness=0.45, gain=-8), modal(0.22, 2.2, 1318.5, 360, modes=5, hardness=0.45, gain=-10), tone(0, 2.0, 440, env=decay(2.0, 0.02), gain=-18)],
      chain={'room': {'size': 1.2, 'decay': 1.6, 'mix': 0.3}}, variants=1),
]
save('project.json', 'Dasu lesson films', sounds, variants=1, level={'mode': 'match', 'ceiling_dbtp': -1, 'limit_db': 6, 'target_lufs': -20})
