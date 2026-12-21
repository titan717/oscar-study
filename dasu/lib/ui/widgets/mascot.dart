import 'dart:math';

import 'package:flutter_svg/flutter_svg.dart';
import 'package:material_ui/material_ui.dart';

import '../../services/services.dart';

/// Dasu, the fluffy blue study monster, rigged from layered vector parts.
///
/// Hierarchy (each level inherits its parent's motion):
///
///   root ─ shadow (scales with height)
///        └ figure (squash & stretch about the feet)
///            ├ footL, footR      (tuck in the air, shuffle at rest)
///            ├ armL, armR        (shoulder pivots, overlapping action)
///            ├ body              (breath)
///            └ head              (tilt + lagging bob)
///                ├ hornL, hornR  (spring wobble, lag behind the head)
///                ├ tuft          (follow-through sway)
///                └ face          (whites → pupils that look around, lids, brows, mouth)
///
/// Parts and pivots come from scripts/mascot.mjs (one 224 × 224 canvas whose
/// origin is at -12, -26). Keep [_poses] in sync with POSES there.
class Mascot extends StatefulWidget {
  final String pose;
  final double size;
  final bool animate;
  final bool tappable;
  const Mascot({super.key, this.pose = 'idle', this.size = 140, this.animate = true, this.tappable = true});
  @override
  State<Mascot> createState() => _MascotState();
}

class _Pose {
  /// 'open' (whites + pupils), 'wow' (whites + small pupils) or a single part name.
  final String eyes, mouth;
  final String? brows, front, back;
  final double armL, armR, tilt;
  final List<String> extra;
  final bool hop;
  const _Pose(this.eyes, this.mouth, this.armL, this.armR, {this.brows, this.front, this.back, this.tilt = 0, this.extra = const [], this.hop = false});
}

const _poses = <String, _Pose>{
  'idle': _Pose('open', 'mouthSmile', 0, 0),
  'blink': _Pose('eyesClosed', 'mouthSmile', 0, 0),
  'happy': _Pose('eyesHappy', 'mouthOpen', 34, -34, tilt: -4, extra: ['sparkles'], hop: true),
  'cheer': _Pose('eyesHappy', 'mouthOpen', 40, -122, tilt: 8, extra: ['sparkles'], hop: true),
  'wave': _Pose('open', 'mouthOpen', 0, -124, tilt: -3),
  'wow': _Pose('wow', 'mouthWow', 92, -92, extra: ['sparkles'], hop: true),
  'think': _Pose('open', 'mouthHmm', 0, -108, tilt: 5, brows: 'browsThink', extra: ['thought']),
  'read': _Pose('open', 'mouthSmile', -44, 44, front: 'book'),
  'determined': _Pose('open', 'mouthFlat', 56, -56, brows: 'browsDetermined'),
  'sad': _Pose('open', 'mouthSad', -10, 10, tilt: -5, brows: 'browsSad', extra: ['tear']),
  'sleep': _Pose('eyesClosed', 'mouthSleep', -6, 6, tilt: 7, extra: ['zzz']),
  'fire': _Pose('eyesHappy', 'mouthOpen', 96, -40, brows: 'browsDetermined', back: 'flame', hop: true),
  'trophy': _Pose('eyesHappy', 'mouthOpen', -48, 48, front: 'trophy', extra: ['sparkles'], hop: true),
};

// Canvas → unit square.
const _ox = -12.0, _oy = -26.0, _w = 224.0;
Alignment _al(double x, double y) => Alignment((x - _ox) / _w * 2 - 1, (y - _oy) / _w * 2 - 1);
final _pivArmL = _al(62, 122), _pivArmR = _al(138, 122);
final _pivHornL = _al(60, 50), _pivHornR = _al(140, 50), _pivTuft = _al(100, 36);
final _pivFootL = _al(80, 174), _pivFootR = _al(120, 174);
final _pivHead = _al(100, 128), _pivEyes = _al(100, 86), _pivBody = _al(100, 186), _pivFlame = _al(100, 196);

/// A damped spring for secondary motion: x follows a target with overshoot.
class _Spring {
  double x = 0, v = 0;
  void step(double target, double dt, {double k = 160, double c = 11}) {
    final a = k * (target - x) - c * v;
    v += a * dt;
    x += v * dt;
  }
}

class _MascotState extends State<Mascot> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(days: 1));
  final _rnd = Random();
  double _t = 0;
  // blink
  double _nextBlink = 2.5, _blinkAt = -10;
  bool _double = false;
  // gaze, in canvas units, kept inside the eye whites
  Offset _gaze = Offset.zero, _gazeTo = Offset.zero;
  double _nextGaze = 1.5;
  // idle weight shift
  double _nextShuffle = 4, _shuffleAt = -10;
  int _shuffleFoot = 1;
  // reactions
  double _popAt = -10, _tapAt = -10;
  String _shown = 'idle';
  // secondary motion
  final _hornL = _Spring(), _hornR = _Spring(), _tuft = _Spring();
  // Pose springs: arms and lean ease into every new pose with overshoot and settle.
  final _armL = _Spring(), _armR = _Spring(), _lean = _Spring(), _headLag = _Spring();
  double _prevHeadY = 0, _gazeHold = 0;

  @override
  void initState() {
    super.initState();
    _shown = widget.pose;
    _popAt = 0;
    final p0 = _poses[_shown] ?? _poses['idle']!;
    _armL.x = p0.armL;
    _armR.x = p0.armR;
    _lean.x = p0.tilt;
    _c.addListener(_tick);
  }

  bool get _live => widget.animate && !(MediaQuery.maybeOf(context)?.disableAnimations ?? false);

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    // Only tick while motion is allowed; a still mascot costs nothing.
    if (_live && !_c.isAnimating) _c.forward();
    if (!_live && _c.isAnimating) _c.stop();
  }

  @override
  void didUpdateWidget(Mascot old) {
    super.didUpdateWidget(old);
    if (old.pose != widget.pose) {
      _shown = widget.pose;
      _popAt = _t; // pop into the new pose
    }
    if (_live && !_c.isAnimating) _c.forward();
    if (!_live && _c.isAnimating) _c.stop();
  }

  void _tick() {
    final t = _c.lastElapsedDuration == null ? 0.0 : _c.lastElapsedDuration!.inMicroseconds / 1e6;
    final dt = (t - _t).clamp(0.0, .05);
    _t = t;
    if (_t > _nextBlink) {
      _blinkAt = _t;
      _double = _rnd.nextDouble() < .22;
      _nextBlink = _t + 2.4 + _rnd.nextDouble() * 3.2;
    }
    if (_t > _nextGaze && _t - _tapAt > 1.2) {
      final look = _rnd.nextDouble() < .45;
      _gazeTo = look ? Offset((_rnd.nextDouble() * 2 - 1) * 4, (_rnd.nextDouble() * 2 - 1) * 2.6) : Offset.zero;
      _nextGaze = _t + .3 + 1.2 + _rnd.nextDouble() * 2.8; // dart, then hold at least 300 ms
      // Blink with big eye moves, as people do.
      if (look && _rnd.nextDouble() < .3) _blinkAt = _t;
    }
    if (_t > _nextShuffle) {
      _shuffleAt = _t;
      _shuffleFoot = _rnd.nextBool() ? 1 : -1;
      _nextShuffle = _t + 5 + _rnd.nextDouble() * 5;
    }
    // Eyes dart (saccade) and then hold still.
    _gaze = Offset.lerp(_gaze, _gazeTo, 1 - exp(-dt * 40))!;
    _gazeHold = _gaze.dx;
    final p = _pose;
    final tapping = (_t - _tapAt) < .9 && p.front == null && !_isHopPose;
    _armL.step(tapping ? 40 : p.armL, dt, k: 220, c: 18);
    _armR.step(tapping ? -40 : p.armR, dt, k: 220, c: 18);
    _lean.step(p.tilt, dt, k: 120, c: 14);
    _headLag.step(_hop(_t).$1, dt, k: 260, c: 16);
    // Horns and tuft are driven by how fast the head moves vertically, so they lag and wobble.
    final headY = _headY(_t);
    final vy = dt > 0 ? (headY - _prevHeadY) / dt : 0.0;
    _prevHeadY = headY;
    final sway = _swayTarget(_t);
    // Horns are bone: barely any wobble. The leaf sprout carries the follow-through.
    _hornL.step(-vy * .015 + sway * .08, dt, k: 220, c: 20);
    _hornR.step(vy * .015 + sway * .08, dt, k: 220, c: 20);
    _tuft.step(sway * 1.3 - vy * .12, dt, k: 60, c: 5);
    setState(() {});
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  void _onTap(TapDownDetails d) {
    _tapAt = _t;
    // Look at the finger.
    final s = widget.size;
    final dx = (d.localPosition.dx / s - .5) * 2, dy = (d.localPosition.dy / s - .38) * 2;
    _gazeTo = Offset((dx * 5).clamp(-4.5, 4.5), (dy * 4).clamp(-3, 3));
    Sfx.play('tap');
    Sfx.haptic();
  }

  _Pose get _pose => _poses[_shown] ?? _poses['idle']!;
  double get _period => _shown == 'sleep' ? 4.2 : 2.6;

  bool get _isHopPose => _pose.hop && (_t - _popAt) < 3.0;

  // Hop: anticipation crouch, take-off stretch, neutral at the apex, landing
  // stretch then squash that springs back. Hop poses jump twice on entry and
  // then settle into breathing; a tap gives one quick hop.
  (double, double, double) _hop(double t) {
    final tapping = (t - _tapAt) < .5;
    final since = t - _popAt;
    final entering = _pose.hop && since < 3.0;
    if (!(entering || tapping)) return (0, 0, 0);
    final cyc = tapping ? .5 : 1.5;
    final local = tapping ? t - _tapAt : since;
    if (!tapping && local > cyc * 2) return (0, 0, 0);
    final ph = (local % cyc) / cyc;
    if (ph < .12) return (0, .08 * sin(pi * ph / .12), 0); // crouch
    if (ph < .52) {
      final k = (ph - .12) / .40;
      return (-18 * sin(pi * k), -.06 * cos(pi * k).abs(), sin(pi * k)); // stretch at take-off and landing
    }
    final k = (ph - .52) / .48;
    return (0, .1 * exp(-k * 7) * cos(k * 18), 0);
  }

  double _headY(double t) => -1.4 * sin(2 * pi * (t - .18) / _period) + _hop(t).$1;
  double _swayTarget(double t) {
    final dtap = t - _tapAt;
    final jig = dtap < .9 ? 7 * exp(-dtap * 5) * sin(dtap * 30) : 0.0;
    return 4 * sin(2 * pi * (t - .32) / _period) + jig * 1.2;
  }

  Widget _part(String name) => SvgPicture.asset('assets/mascot/parts/$name.svg', width: widget.size, height: widget.size, fit: BoxFit.fill);
  Widget _rot(Widget w, double deg, Alignment a) => deg == 0 ? w : Transform.rotate(angle: deg * pi / 180, alignment: a, child: w);
  Widget _move(Widget w, double dx, double dy) => (dx == 0 && dy == 0) ? w : Transform.translate(offset: Offset(dx * widget.size / _w, dy * widget.size / _w), child: w);

  @override
  Widget build(BuildContext context) {
    final reduce = MediaQuery.maybeOf(context)?.disableAnimations ?? false;
    final live = widget.animate && !reduce;
    final t = live ? _t : 0.0;
    final tapping = live && (t - _tapAt) < .9;
    var p = _pose;
    if (tapping && !p.hop) p = _Pose('eyesHappy', 'mouthOpen', p.armL, p.armR, tilt: p.tilt, front: p.front, extra: const ['sparkles']);

    final b = sin(2 * pi * t / _period); // breath
    final (hopY, squash, air) = live ? _hop(t) : (0.0, 0.0, 0.0);

    final dp = t - _popAt;
    final pop = live && dp < .7 ? -.14 * exp(-dp * 7) * cos(dp * 22) : 0.0;
    final sx = 1 - .012 * b + squash + pop * .5;
    final sy = 1 + .018 * b - squash + pop;

    // Blink: close fast (60 ms), open slower (120 ms). The whites squash to a line.
    double eyeY = 1;
    final openEyes = p.eyes == 'open' || p.eyes == 'wow';
    if (live && openEyes) {
      double lid(double d) {
        if (d < 0 || d > .18) return 1;
        if (d < .06) return 1 - d / .06;
        final k = (d - .06) / .12;
        return 1 - (1 - k) * (1 - k); // ease-out opening
      }
      final d = t - _blinkAt;
      eyeY = max(.08, min(lid(d), _double ? lid(d - .22) : 1));
    }

    final headTilt = live ? 1.6 * sin(t * .9) + _gazeHold / 4.5 * 1.5 + (tapping ? 4 * exp(-(t - _tapAt) * 4) * sin((t - _tapAt) * 26) : 0) : 0.0;
    // The head trails the body on hops (it lands a beat late).
    final headBob = live ? -1.4 * sin(2 * pi * (t - .18) / _period) + (_headLag.x - hopY) : 0.0;

    double armSwing(int side) {
      if (!live) return 0;
      if (_shown == 'wave' && side == 1) return 16 * sin(2 * pi * t / .85);
      if (air > 0) return side * -14 * air; // arms fling up when airborne, settle on landing
      return side * 2.5 * sin(2 * pi * (t - .1) / _period);
    }

    // Feet: tuck toes down in the air; a little weight-shift tap at rest.
    double footRot(int side) {
      if (!live) return 0;
      if (air > 0) return side * 10 * air;
      final ds = t - _shuffleAt;
      if (side == _shuffleFoot && ds < .5) return side * -9 * sin(pi * ds / .5);
      return 0;
    }

    bool up(double d) => d.abs() > 60 || p.front != null;
    final aL = live ? _armL.x : p.armL, aR = live ? _armR.x : p.armR;
    final armL = _rot(_part('armL'), aL + armSwing(-1), _pivArmL);
    final armR = _rot(_part('armR'), aR + armSwing(1), _pivArmR);

    Widget twinkle(String name, double phase) {
      final s = .75 + .25 * sin(2 * pi * (t + phase) / 1.1);
      return Opacity(opacity: (.55 + .45 * s).clamp(0, 1), child: Transform.scale(scale: .9 + .14 * s, child: _part(name)));
    }

    Widget extra(String e) {
      switch (e) {
        case 'sparkles':
          return twinkle('sparkles', 0);
        case 'zzz':
          // Rises and fades with an ease-out, a new Z every 3 s.
          final k = (t % 3) / 3, e = 1 - pow(1 - k, 3).toDouble();
          return Opacity(opacity: live ? (k < .15 ? k / .15 : 1 - (k - .15) / .85).clamp(0, 1) : 1, child: _move(Transform.scale(scale: live ? .8 + .2 * e : 1, alignment: _al(170, 30), child: _part('zzz')), live ? 6 * e : 0, live ? -12 * e : 0));
        case 'tear':
          final k = (t % 2.2) / 2.2;
          return Opacity(opacity: live ? (k < .8 ? 1 : (1 - k) * 5) : 1, child: _move(_part('tear'), 0, live ? 14 * k : 0));
        case 'thought':
          return _move(_part('thought'), 0, live ? 2 * sin(t * 2) : 0);
      }
      return _part(e);
    }

    Widget eyes() {
      if (!openEyes) return _part(p.eyes);
      final pupils = _move(_part(p.eyes == 'wow' ? 'pupilsSmall' : 'pupils'), live ? _gaze.dx : 0, live ? _gaze.dy : 0);
      return Transform.scale(scaleY: eyeY, alignment: _pivEyes, child: Stack(children: [_part('eyeWhites'), pupils]));
    }

    final face = Stack(children: [
      _part('cheeks'),
      eyes(),
      if (p.brows != null) _move(_part(p.brows!), 0, live && air > 0 ? -2 * air : 0),
      _part(p.mouth),
    ]);

    final head = Transform.rotate(
      angle: headTilt * pi / 180,
      alignment: _pivHead,
      child: _move(
          Stack(children: [
            _rot(_part('hornL'), live ? _hornL.x : 0, _pivHornL),
            _rot(_part('hornR'), live ? _hornR.x : 0, _pivHornR),
            _rot(_part('tuft'), live ? _tuft.x : 0, _pivTuft),
            _part('head'),
            face,
          ]),
          0,
          headBob),
    );

    final tilt = (live ? _lean.x : p.tilt) + (live && p.tilt != 0 ? .8 * sin(t * 1.3) : 0);
    final figure = Transform(
      alignment: _pivBody,
      transform: Matrix4.diagonal3Values(sx, sy, 1)..multiply(Matrix4.rotationZ(tilt * pi / 180)),
      child: Stack(children: [
        _rot(_part('footL'), footRot(-1), _pivFootL),
        _rot(_part('footR'), footRot(1), _pivFootR),
        if (!up(p.armL)) armL,
        if (!up(p.armR)) armR,
        _part('body'),
        head,
        if (p.front != null) _part(p.front!),
        if (up(p.armL)) armL,
        if (up(p.armR)) armR,
      ]),
    );

    final shadowScale = 1 + hopY / 60;
    final all = SizedBox(
      width: widget.size,
      height: widget.size,
      child: Stack(children: [
        Transform.scale(scaleX: shadowScale, scaleY: shadowScale, alignment: _al(100, 193), child: Opacity(opacity: (1 + hopY / 40).clamp(.3, 1), child: _part('shadow'))),
        if (p.back != null) _move(_flame(live, t, p.back!), 0, hopY),
        _move(figure, 0, hopY),
        for (final e in p.extra) extra(e),
      ]),
    );
    final framed = RepaintBoundary(child: all);
    if (!widget.tappable) return Semantics(label: 'Dasu', image: true, child: framed);
    return Semantics(label: 'Dasu, tap to say hi', button: true, child: GestureDetector(onTapDown: _onTap, behavior: HitTestBehavior.opaque, child: framed));
  }

  // The streak flame burns behind the whole figure and flickers from its base.
  Widget _flame(bool live, double t, String part) => Transform.scale(
        scaleX: live ? 1 + .03 * sin(t * 9) : 1,
        scaleY: live ? 1 + .07 * sin(t * 13) + .03 * sin(t * 21) : 1,
        alignment: _pivFlame,
        child: _part(part),
      );
}
