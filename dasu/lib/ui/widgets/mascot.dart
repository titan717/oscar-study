import 'dart:math';

import 'package:flutter_svg/flutter_svg.dart';
import 'package:material_ui/material_ui.dart';

import '../../services/services.dart';

/// Dasu, the plush study buddy, built from layered vector parts so every part
/// can move on its own: breathing squash and stretch, blinking, eyes that look
/// around, sprouts that sway with follow-through, hops with landing squash,
/// waving, twinkling sparkles and a giggle when tapped.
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
  final String eyes, mouth;
  final String? brows, front, top;
  final double armL, armR;
  final List<String> extra;
  final bool hop;
  const _Pose(this.eyes, this.mouth, this.armL, this.armR, {this.brows, this.front, this.top, this.extra = const [], this.hop = false});
}

const _poses = <String, _Pose>{
  'idle': _Pose('eyes', 'mouthSmile', 0, 0),
  'blink': _Pose('eyesClosed', 'mouthSmile', 0, 0),
  'happy': _Pose('eyesHappy', 'mouthOpen', 70, -70, extra: ['sparkles'], hop: true),
  'cheer': _Pose('eyesHappy', 'mouthOpen', 112, -112, extra: ['sparkles'], hop: true),
  'wave': _Pose('eyes', 'mouthOpen', 0, -122),
  'wow': _Pose('eyesWow', 'mouthWow', 96, -96, extra: ['sparkles'], hop: true),
  'think': _Pose('eyes', 'mouthHmm', 0, -104, brows: 'browsThink', extra: ['thought']),
  'read': _Pose('eyes', 'mouthSmile', -46, 46, front: 'book'),
  'determined': _Pose('eyes', 'mouthFlat', 56, -56, brows: 'browsDetermined'),
  'sad': _Pose('eyes', 'mouthSad', -12, 12, brows: 'browsSad', extra: ['tear']),
  'sleep': _Pose('eyesClosed', 'mouthSleep', -6, 6, extra: ['zzz']),
  'fire': _Pose('eyesHappy', 'mouthOpen', 104, -104, brows: 'browsDetermined', top: 'flame', hop: true),
  'trophy': _Pose('eyesHappy', 'mouthOpen', -50, 50, front: 'trophy', extra: ['sparkles'], hop: true),
};

// Canvas → unit square.
const _ox = -12.0, _oy = -26.0, _w = 224.0;
Alignment _al(double x, double y) => Alignment((x - _ox) / _w * 2 - 1, (y - _oy) / _w * 2 - 1);
final _pivArmL = _al(64, 126), _pivArmR = _al(136, 126), _pivSproutL = _al(76, 40), _pivSproutR = _al(124, 40);
final _pivHead = _al(100, 132), _pivEyes = _al(100, 93), _pivBody = _al(100, 186), _pivTop = _al(100, 10);

class _MascotState extends State<Mascot> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(days: 1));
  final _rnd = Random();
  double _t = 0;
  // blink
  double _nextBlink = 2.5, _blinkAt = -10;
  bool _double = false;
  // gaze
  Offset _gaze = Offset.zero, _gazeTo = Offset.zero;
  double _nextGaze = 1.5;
  // reactions
  double _popAt = -10, _tapAt = -10;
  String _shown = 'idle';

  @override
  void initState() {
    super.initState();
    _shown = widget.pose;
    _c.addListener(_tick);
    if (widget.animate) _c.forward();
  }

  @override
  void didUpdateWidget(Mascot old) {
    super.didUpdateWidget(old);
    if (old.pose != widget.pose) {
      _shown = widget.pose;
      _popAt = _t; // pop into the new pose
    }
    if (widget.animate && !_c.isAnimating) _c.forward();
  }

  void _tick() {
    final t = _c.lastElapsedDuration == null ? 0.0 : _c.lastElapsedDuration!.inMicroseconds / 1e6;
    final dt = (t - _t).clamp(0.0, .1);
    _t = t;
    if (_t > _nextBlink) {
      _blinkAt = _t;
      _double = _rnd.nextDouble() < .22;
      _nextBlink = _t + 2.4 + _rnd.nextDouble() * 3.2;
    }
    if (_t > _nextGaze) {
      final look = _rnd.nextDouble() < .45;
      _gazeTo = look ? Offset((_rnd.nextDouble() * 2 - 1) * 3.2, (_rnd.nextDouble() * 2 - 1) * 1.8) : Offset.zero;
      _nextGaze = _t + 1.2 + _rnd.nextDouble() * 2.8;
    }
    // Eyes move quickly then settle (critically damped feel).
    _gaze = Offset.lerp(_gaze, _gazeTo, 1 - exp(-dt * 14))!;
    setState(() {});
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  void _onTap() {
    _tapAt = _t;
    Sfx.play('tap');
    Sfx.haptic();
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
    var p = _poses[_shown] ?? _poses['idle']!;
    if (tapping && !p.hop) p = _Pose('eyesHappy', 'mouthOpen', p.front != null ? p.armL : 40, p.front != null ? p.armR : -40, front: p.front, extra: const ['sparkles']);

    final sleeping = _shown == 'sleep';
    final period = sleeping ? 4.2 : 2.6;
    final b = sin(2 * pi * t / period); // breath
    final bLag = sin(2 * pi * (t - .18) / period);

    // Hop: up for the first 45% of a 1.5 s cycle, then a landing squash that springs back.
    double hopY = 0, squash = 0;
    if (live && (p.hop || tapping)) {
      final cyc = tapping ? .45 : 1.5;
      final ph = (((tapping ? t - _tapAt : t)) % cyc) / cyc;
      if (ph < .45) {
        hopY = -16 * sin(pi * ph / .45);
        squash = ph < .06 ? .07 * (1 - ph / .06) : -.04 * sin(pi * ph / .45);
      } else {
        final k = (ph - .45) / .55;
        squash = .09 * exp(-k * 7) * cos(k * 18);
      }
    }
    // Pop when the pose changes, jiggle when tapped (damped springs).
    final dp = t - _popAt;
    final pop = live && dp < .7 ? -.14 * exp(-dp * 7) * cos(dp * 22) : 0.0;
    final dtap = t - _tapAt;
    final jig = live && dtap < .9 ? 7 * exp(-dtap * 5) * sin(dtap * 30) : 0.0;

    final sx = 1 - .012 * b + squash + pop * .5;
    final sy = 1 + .018 * b - squash + pop;

    // Blink (eyes that are open only).
    double eyeY = 1;
    if (live && (p.eyes == 'eyes' || p.eyes == 'eyesWow')) {
      double lid(double d) => d < 0 || d > .14 ? 1 : (1 - .92 * sin(pi * d / .14));
      final d = t - _blinkAt;
      eyeY = min(lid(d), _double ? lid(d - .2) : 1);
    }

    final sway = live ? 5.5 * sin(2 * pi * (t - .32) / period) + hopY * -.35 + jig * 1.2 : 0.0;
    final headTilt = live ? 1.6 * sin(t * .9) + jig * .6 : 0.0;
    final headBob = live ? -1.4 * bLag : 0.0;
    double armSwing(int side) {
      if (!live) return 0;
      if (_shown == 'wave' && side == 1) return 16 * sin(2 * pi * t / .85);
      if (p.hop) return side * -10 * sin(pi * (((t % 1.5) / 1.5).clamp(0, .45) / .45));
      return side * 2.5 * sin(2 * pi * (t - .1) / period);
    }

    final up = (double d) => d.abs() > 60 || p.front != null;
    final armL = _rot(_part('armL'), p.armL + armSwing(-1), _pivArmL);
    final armR = _rot(_part('armR'), p.armR + armSwing(1), _pivArmR);

    Widget twinkle(String name, double phase) {
      final s = .75 + .25 * sin(2 * pi * (t + phase) / 1.1);
      return Opacity(opacity: (.55 + .45 * s).clamp(0, 1), child: Transform.scale(scale: .9 + .14 * s, child: _part(name)));
    }

    Widget extra(String e) {
      switch (e) {
        case 'sparkles':
          return twinkle('sparkles', 0);
        case 'zzz':
          final k = (t % 3) / 3;
          return Opacity(opacity: live ? (1 - k).clamp(0, 1) : 1, child: _move(_part('zzz'), live ? 6 * k : 0, live ? -10 * k : 0));
        case 'tear':
          final k = (t % 2.2) / 2.2;
          return Opacity(opacity: live ? (k < .8 ? 1 : (1 - k) * 5) : 1, child: _move(_part('tear'), 0, live ? 14 * k : 0));
        case 'thought':
          return _move(_part('thought'), 0, live ? 2 * sin(t * 2) : 0);
      }
      return _part(e);
    }

    final face = Stack(children: [
      _part('cheeks'),
      _move(Transform.scale(scaleY: eyeY, alignment: _pivEyes, child: _part(p.eyes)), p.eyes == 'eyes' || p.eyes == 'eyesWow' ? _gaze.dx : 0, p.eyes == 'eyes' || p.eyes == 'eyesWow' ? _gaze.dy : 0),
      if (p.brows != null) _part(p.brows!),
      _part(p.mouth),
    ]);

    final head = Transform.rotate(
      angle: headTilt * pi / 180,
      alignment: _pivHead,
      child: _move(
          Stack(children: [
            _rot(_part('sproutL'), -sway, _pivSproutL),
            _rot(_part('sproutR'), sway * .85, _pivSproutR),
            _part('head'),
            if (p.top != null)
              Transform.scale(scaleY: live ? 1 + .08 * sin(t * 13) : 1, alignment: _pivTop, child: _move(_flame(), 0, 0)),
            face,
          ]),
          0,
          headBob),
    );

    final figure = Transform(
      alignment: _pivBody,
      transform: Matrix4.diagonal3Values(sx, sy, 1),
      child: Stack(children: [
        _part('feet'),
        _part('body'),
        if (!up(p.armL)) armL,
        if (!up(p.armR)) armR,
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
        _move(figure, 0, hopY),
        for (final e in p.extra) extra(e),
      ]),
    );
    if (!widget.tappable) return all;
    return GestureDetector(onTap: _onTap, behavior: HitTestBehavior.opaque, child: all);
  }

  // The flame sits on the hood; parts/flame.svg is drawn at the top of the canvas.
  Widget _flame() => Transform.translate(
        offset: Offset(0, -28 * widget.size / _w),
        child: Transform.scale(scale: .8, alignment: _al(100, 26), child: _part('flame')),
      );
}
