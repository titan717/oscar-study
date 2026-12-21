import 'dart:async';
import 'dart:math';

import 'package:flutter_svg/flutter_svg.dart';
import 'package:material_ui/material_ui.dart';

import '../../services/services.dart';
import '../../theme.dart';

export 'mascot.dart';

/// Detailed vector icon from assets/icons.
/// A one-colour UI glyph from the Dasu set (assets/icons/ui-*.svg), sized and
/// tinted like a Material [Icon] so it drops in anywhere one would.
class Glyph extends StatelessWidget {
  final String name;
  final double? size;
  final Color? color;
  const Glyph(this.name, {super.key, this.size, this.color});
  @override
  Widget build(BuildContext context) {
    final t = IconTheme.of(context);
    return DIcon(name, size: size ?? t.size ?? 24, tint: color ?? t.color ?? Dasu.of(context).soft);
  }
}

class DIcon extends StatelessWidget {
  final String name;
  final double size;
  final Color? tint;
  const DIcon(this.name, {super.key, this.size = 28, this.tint});
  @override
  Widget build(BuildContext context) => SvgPicture.asset(
        'assets/icons/$name.svg',
        width: size,
        height: size,
        colorFilter: tint == null ? null : ColorFilter.mode(tint!, BlendMode.srcIn),
      );
}

/// The signature 3D button: a coloured face sitting on a darker lip that
/// sinks when pressed.
class ChunkyButton extends StatefulWidget {
  final String label;
  final VoidCallback? onTap;
  final Color color;
  final Color? lip;
  final Color textColor;
  final bool outline;
  final Widget? leading;
  final double height;
  final bool expand;
  final double radius;
  final String? sound;
  /// Spoken name for icon-only buttons (empty [label]).
  final String? semanticLabel;
  const ChunkyButton({
    super.key,
    required this.label,
    this.onTap,
    this.color = DasuColors.brand,
    this.lip,
    this.textColor = Colors.white,
    this.outline = false,
    this.leading,
    this.height = 52,
    this.expand = true,
    this.radius = 16,
    this.sound = 'tap',
    this.semanticLabel,
  });
  const ChunkyButton.outline({super.key, required this.label, this.onTap, this.leading, this.height = 52, this.expand = true, this.radius = 16, this.sound = 'tap', this.semanticLabel})
      : color = Colors.transparent,
        lip = null,
        textColor = DasuColors.brandText,
        outline = true;
  @override
  State<ChunkyButton> createState() => _ChunkyButtonState();
}

class _ChunkyButtonState extends State<ChunkyButton> {
  bool _down = false;
  @override
  Widget build(BuildContext context) {
    final p = Dasu.of(context);
    final enabled = widget.onTap != null;
    // White labels need 3:1 at the button's large bold size, so bright fills are deepened a little.
    final fill = widget.textColor == Colors.white ? DasuColors.deep(widget.color, 3) : widget.color;
    final face = !enabled ? p.locked : (widget.outline ? p.card : fill);
    final lip = !enabled ? p.lockedLip : (widget.outline ? p.line : (widget.lip ?? DasuColors.darken(fill, .12)));
    final text = !enabled ? p.soft : (widget.outline ? (widget.textColor) : widget.textColor);
    const depth = 4.0;
    final child = Row(
      mainAxisSize: widget.expand ? MainAxisSize.max : MainAxisSize.min,
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        if (widget.leading != null) widget.leading!,
        if (widget.leading != null && widget.label.isNotEmpty) const SizedBox(width: 10),
        if (widget.label.isNotEmpty) Flexible(child: Text(widget.label.toUpperCase(), textAlign: TextAlign.center, maxLines: 2, overflow: TextOverflow.ellipsis, style: DasuText.button(text).copyWith(fontSize: 19, letterSpacing: .5))),
      ],
    );
    return Pressable(
      label: widget.semanticLabel ?? widget.label,
      onTap: enabled ? () {
        if (widget.sound != null) Sfx.play(widget.sound!);
        widget.onTap!();
      } : null,
      child: MouseRegion(
      cursor: enabled ? SystemMouseCursors.click : SystemMouseCursors.basic,
      child: GestureDetector(
        onTapDown: enabled ? (_) => setState(() => _down = true) : null,
        onTapCancel: () => setState(() => _down = false),
        onTapUp: enabled
            ? (_) {
                setState(() => _down = false);
                if (widget.sound != null) Sfx.play(widget.sound!);
                Sfx.haptic();
                widget.onTap!();
              }
            : null,
        child: SizedBox(
          height: widget.height + depth,
          width: widget.expand ? double.infinity : null,
          child: Stack(children: [
            Positioned.fill(top: depth, child: DecoratedBox(decoration: BoxDecoration(color: lip, borderRadius: BorderRadius.circular(widget.radius)))),
            // The face is the sizing child, so a non-expanded button hugs its label.
            AnimatedPadding(
              duration: const Duration(milliseconds: 60),
              padding: EdgeInsets.only(top: _down ? depth : 0, bottom: _down ? 0 : depth),
              child: Container(
                height: widget.height,
                width: widget.expand ? double.infinity : null,
                padding: EdgeInsets.symmetric(horizontal: widget.label.isEmpty ? 0 : 18),
                alignment: widget.expand ? Alignment.center : null,
                decoration: BoxDecoration(
                  color: face,
                  borderRadius: BorderRadius.circular(widget.radius),
                  border: widget.outline ? Border.all(color: p.line, width: 2) : null,
                ),
                child: widget.expand ? child : Center(widthFactor: 1, child: child),
              ),
            ),
          ]),
        ),
      ),
    ));
  }
}

/// Accessibility shell for Dasu's custom tappables: a button in the semantics
/// tree, focusable with Tab, activated with Enter or Space, with a visible
/// focus ring.
class Pressable extends StatefulWidget {
  final Widget child;
  final VoidCallback? onTap;
  final String? label;
  final bool selected;
  const Pressable({super.key, required this.child, this.onTap, this.label, this.selected = false});
  @override
  State<Pressable> createState() => _PressableState();
}

class _PressableState extends State<Pressable> {
  bool _focus = false;
  @override
  Widget build(BuildContext context) {
    final enabled = widget.onTap != null;
    return Semantics(
      button: true,
      enabled: enabled,
      selected: widget.selected,
      label: widget.label,
      excludeSemantics: widget.label != null,
      child: FocusableActionDetector(
        enabled: enabled,
        onShowFocusHighlight: (v) => setState(() => _focus = v),
        actions: {ActivateIntent: CallbackAction<ActivateIntent>(onInvoke: (_) {
          Sfx.haptic();
          widget.onTap?.call();
          return null;
        })},
        child: DecoratedBox(
          position: DecorationPosition.foreground,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(18),
            border: _focus ? Border.all(color: DasuColors.fur, width: 3) : null,
          ),
          child: widget.child,
        ),
      ),
    );
  }
}

/// A tappable card with a 2px border and a lip, used for options and tiles.
class TileCard extends StatefulWidget {
  final Widget child;
  final VoidCallback? onTap;
  final Color? border;
  final Color? fill;
  final EdgeInsets padding;
  final double radius;
  final bool selected;
  const TileCard({super.key, required this.child, this.onTap, this.border, this.fill, this.padding = const EdgeInsets.all(14), this.radius = 16, this.selected = false});
  @override
  State<TileCard> createState() => _TileCardState();
}

class _TileCardState extends State<TileCard> {
  bool _down = false;
  @override
  Widget build(BuildContext context) {
    final p = Dasu.of(context);
    final border = widget.border ?? (widget.selected ? DasuColors.brand : p.line);
    final fill = widget.fill ?? (widget.selected ? (p.dark ? DasuColors.brandNight : DasuColors.brandLight) : p.card);
    const depth = 3.0;
    return Pressable(
      selected: widget.selected,
      onTap: widget.onTap == null ? null : () {
        Sfx.play('tap');
        widget.onTap!();
      },
      child: MouseRegion(
      cursor: widget.onTap != null ? SystemMouseCursors.click : SystemMouseCursors.basic,
      child: GestureDetector(
        onTapDown: widget.onTap != null ? (_) => setState(() => _down = true) : null,
        onTapCancel: () => setState(() => _down = false),
        onTapUp: widget.onTap != null
            ? (_) {
                setState(() => _down = false);
                Sfx.play('tap');
                Sfx.haptic();
                widget.onTap!();
              }
            : null,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 70),
          margin: EdgeInsets.only(top: _down ? depth : 0, bottom: _down ? 0 : depth),
          decoration: BoxDecoration(
            color: fill,
            borderRadius: BorderRadius.circular(widget.radius),
            border: Border.all(color: border, width: 2),
            boxShadow: [if (!_down) BoxShadow(color: border, offset: const Offset(0, depth), blurRadius: 0)],
          ),
          padding: widget.padding,
          child: widget.child,
        ),
      ),
    ));
  }
}

class DasuProgressBar extends StatelessWidget {
  final double value;
  final Color color;
  final double height;
  final Color? track;
  const DasuProgressBar({super.key, required this.value, this.color = DasuColors.brand, this.height = 16, this.track});
  @override
  Widget build(BuildContext context) {
    final p = Dasu.of(context);
    return LayoutBuilder(builder: (context, c) {
      final w = c.maxWidth * value.clamp(0.0, 1.0);
      return Container(
        height: height,
        decoration: BoxDecoration(color: track ?? p.line, borderRadius: BorderRadius.circular(height)),
        alignment: Alignment.centerLeft,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 450),
          curve: Curves.easeOutBack,
          width: max(value > 0 ? height : 0, w),
          height: height,
          decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(height)),
          child: Align(
            alignment: const Alignment(0, -.45),
            child: Container(
              margin: EdgeInsets.symmetric(horizontal: height * .55),
              height: height * .26,
              decoration: BoxDecoration(color: Colors.white.withValues(alpha: .32), borderRadius: BorderRadius.circular(height)),
            ),
          ),
        ),
      );
    });
  }
}

/// Speech bubble pointing left towards the mascot.
class Bubble extends StatelessWidget {
  final String text;
  final bool tailLeft;
  const Bubble(this.text, {super.key, this.tailLeft = true});
  @override
  Widget build(BuildContext context) {
    final p = Dasu.of(context);
    return CustomPaint(
      painter: _BubblePainter(p.card, p.line, tailLeft),
      child: Padding(
        padding: EdgeInsets.fromLTRB(tailLeft ? 26 : 16, 14, tailLeft ? 16 : 26, 14),
        child: Text(text, style: DasuText.body1(p.ink)),
      ),
    );
  }
}

class _BubblePainter extends CustomPainter {
  final Color fill, border;
  final bool left;
  _BubblePainter(this.fill, this.border, this.left);
  @override
  void paint(Canvas canvas, Size s) {
    final x0 = left ? 10.0 : 0.0;
    final x1 = left ? s.width : s.width - 10;
    final r = RRect.fromLTRBR(x0, 0, x1, s.height, const Radius.circular(16));
    final path = Path()..addRRect(r);
    final cy = min(s.height / 2, 34.0);
    final tail = Path();
    if (left) {
      tail.moveTo(x0 + 1, cy - 9);
      tail.lineTo(0, cy);
      tail.lineTo(x0 + 1, cy + 9);
    } else {
      tail.moveTo(x1 - 1, cy - 9);
      tail.lineTo(s.width, cy);
      tail.lineTo(x1 - 1, cy + 9);
    }
    final all = Path.combine(PathOperation.union, path, tail);
    canvas.drawPath(all, Paint()..color = fill);
    canvas.drawPath(all, Paint()
      ..color = border
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2);
  }

  @override
  bool shouldRepaint(covariant _BubblePainter o) => o.fill != fill || o.border != border;
}

class StatChip extends StatelessWidget {
  final String icon;
  final String value;
  final Color color;
  final VoidCallback? onTap;
  final String? label;
  const StatChip(this.icon, this.value, this.color, {super.key, this.onTap, this.label});
  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: onTap != null,
      label: label ?? value,
      child: InkResponse(
        onTap: onTap,
        radius: 28,
        // 48 px minimum touch target.
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 48, minWidth: 48),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 6),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              DIcon(icon, size: 26),
              if (value.isNotEmpty) ...[const SizedBox(width: 5), Text(value, style: DasuText.stat(color))],
            ]),
          ),
        ),
      ),
    );
  }
}

/// Lesson text: paragraphs, **bold**, and lines starting with "$ " as formula chips.
class RichBody extends StatelessWidget {
  final String text;
  final double size;
  final Color? color;
  const RichBody(this.text, {super.key, this.size = 17, this.color});

  static List<TextSpan> spans(String s, TextStyle base, Color strong) {
    final out = <TextSpan>[];
    final re = RegExp(r'\*\*(.+?)\*\*');
    var i = 0;
    for (final m in re.allMatches(s)) {
      if (m.start > i) out.add(TextSpan(text: s.substring(i, m.start)));
      out.add(TextSpan(text: m.group(1), style: base.copyWith(fontWeight: FontWeight.w900, color: strong)));
      i = m.end;
    }
    if (i < s.length) out.add(TextSpan(text: s.substring(i)));
    return out;
  }

  @override
  Widget build(BuildContext context) {
    final p = Dasu.of(context);
    final base = DasuText.body1(color ?? p.ink).copyWith(fontSize: size);
    final children = <Widget>[];
    for (final raw in text.split('\n')) {
      final line = raw.trimRight();
      if (line.isEmpty) {
        children.add(const SizedBox(height: 6));
        continue;
      }
      if (line.startsWith(r'$ ')) {
        children.add(Padding(
          padding: const EdgeInsets.symmetric(vertical: 5),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
            decoration: BoxDecoration(
              color: p.dark ? const Color(0xFF2B2440) : const Color(0xFFF3E5FF),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: DasuColors.purple.withValues(alpha: .6), width: 2),
            ),
            child: Text(line.substring(2), style: base.copyWith(fontWeight: FontWeight.w900, color: p.dark ? DasuColors.purple : DasuColors.purpleDark, fontSize: size - .5)),
          ),
        ));
        continue;
      }
      children.add(Padding(
        padding: const EdgeInsets.only(bottom: 4),
        child: Text.rich(TextSpan(style: base, children: spans(line, base, p.dark ? Colors.white : Colors.black))),
      ));
    }
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: children);
  }
}

class Diagram extends StatelessWidget {
  final String id;
  final double? height;
  const Diagram(this.id, {super.key, this.height});
  @override
  Widget build(BuildContext context) {
    final p = Dasu.of(context);
    final maxH = height ?? (MediaQuery.sizeOf(context).height * .36).clamp(160.0, 340.0);
    return Container(
      width: double.infinity,
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: p.line, width: 2)),
      padding: const EdgeInsets.all(8),
      child: Center(
        child: ConstrainedBox(
          constraints: BoxConstraints(maxHeight: maxH),
          child: AspectRatio(
            aspectRatio: 400 / 240,
            child: SvgPicture.asset('assets/diagrams/$id.svg', fit: BoxFit.contain),
          ),
        ),
      ),
    );
  }
}

// ---------------------------------------------------------------- Confetti
class Confetti extends StatefulWidget {
  final bool play;
  final int count;
  const Confetti({super.key, this.play = true, this.count = 90});
  @override
  State<Confetti> createState() => _ConfettiState();
}

class _Piece {
  double x, y, vx, vy, rot, vr, size;
  Color color;
  int shape;
  _Piece(this.x, this.y, this.vx, this.vy, this.rot, this.vr, this.size, this.color, this.shape);
}

class _ConfettiState extends State<Confetti> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 3200));
  final _pieces = <_Piece>[];
  @override
  void initState() {
    super.initState();
    final r = Random();
    const colors = [DasuColors.green, DasuColors.sky, DasuColors.gold, DasuColors.red, DasuColors.purple, DasuColors.fur, DasuColors.teal];
    for (var i = 0; i < widget.count; i++) {
      final left = i.isEven;
      _pieces.add(_Piece(left ? -.02 : 1.02, .55 + r.nextDouble() * .2, (left ? 1 : -1) * (.25 + r.nextDouble() * .55), -(.9 + r.nextDouble() * .7), r.nextDouble() * 6, (r.nextDouble() - .5) * 14,
          6 + r.nextDouble() * 7, colors[r.nextInt(colors.length)], r.nextInt(3)));
    }
    if (widget.play) _c.forward();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.maybeOf(context)?.disableAnimations ?? false) _c.stop();
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => IgnorePointer(
        child: AnimatedBuilder(animation: _c, builder: (context, _) => CustomPaint(size: Size.infinite, painter: _ConfettiPainter(_pieces, _c.value))),
      );
}

class _ConfettiPainter extends CustomPainter {
  final List<_Piece> pieces;
  final double t;
  _ConfettiPainter(this.pieces, this.t);
  @override
  void paint(Canvas canvas, Size s) {
    if (t <= 0 || t >= 1) return;
    final time = t * 3.2;
    for (final p in pieces) {
      final x = (p.x + p.vx * time * .55) * s.width;
      final y = (p.y + p.vy * time + .55 * time * time) * s.height;
      if (y > s.height + 20) continue;
      final paint = Paint()..color = p.color.withValues(alpha: (1 - max(0.0, t - .75) * 4).clamp(0.0, 1.0));
      canvas.save();
      canvas.translate(x, y);
      canvas.rotate(p.rot + p.vr * time);
      final squash = cos((p.rot + time * 9) * 1.3).abs() * .8 + .2;
      switch (p.shape) {
        case 0:
          canvas.drawRect(Rect.fromCenter(center: Offset.zero, width: p.size, height: p.size * .55 * squash), paint);
        case 1:
          canvas.drawCircle(Offset.zero, p.size * .38, paint);
        default:
          canvas.drawRRect(RRect.fromRectAndRadius(Rect.fromCenter(center: Offset.zero, width: p.size * .4, height: p.size * 1.3 * squash), const Radius.circular(2)), paint);
      }
      canvas.restore();
    }
  }

  @override
  bool shouldRepaint(covariant _ConfettiPainter o) => o.t != t;
}

/// Pops a value up, for XP and gem gains.
class PopIn extends StatefulWidget {
  final Widget child;
  final int delayMs;
  const PopIn({super.key, required this.child, this.delayMs = 0});
  @override
  State<PopIn> createState() => _PopInState();
}

class _PopInState extends State<PopIn> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 520));
  @override
  void initState() {
    super.initState();
    Future.delayed(Duration(milliseconds: widget.delayMs), () {
      if (mounted) _c.forward();
    });
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
        animation: _c,
        builder: (context, child) {
          final v = Curves.easeOutBack.transform(_c.value);
          return Opacity(opacity: _c.value.clamp(0, 1), child: Transform.scale(scale: .4 + .6 * v, child: child));
        },
        child: widget.child,
      );
}

/// Shake horizontally when [trigger] changes (wrong answers).
class Shake extends StatefulWidget {
  final Widget child;
  final int trigger;
  const Shake({super.key, required this.child, required this.trigger});
  @override
  State<Shake> createState() => _ShakeState();
}

class _ShakeState extends State<Shake> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 420));
  @override
  void didUpdateWidget(covariant Shake old) {
    super.didUpdateWidget(old);
    if (old.trigger != widget.trigger) _c.forward(from: 0);
  }

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
        animation: _c,
        builder: (context, child) => Transform.translate(offset: Offset(sin(_c.value * pi * 6) * 10 * (1 - _c.value), 0), child: child),
        child: widget.child,
      );
}

class SectionTitle extends StatelessWidget {
  final String text;
  final Widget? trailing;
  const SectionTitle(this.text, {super.key, this.trailing});
  @override
  Widget build(BuildContext context) {
    final p = Dasu.of(context);
    return Padding(
      padding: const EdgeInsets.only(top: 18, bottom: 10),
      child: Row(children: [
        Expanded(child: Text(text, style: DasuText.h3(p.ink))),
        if (trailing != null) trailing!,
      ]),
    );
  }
}

/// Centres content and caps its width on wide screens.
class Constrained extends StatelessWidget {
  final Widget child;
  final double max;
  const Constrained({super.key, required this.child, this.max = 640});
  @override
  Widget build(BuildContext context) => Center(child: ConstrainedBox(constraints: BoxConstraints(maxWidth: max), child: child));
}

String fmtNum(int n) {
  if (n >= 100000) return '${(n / 1000).round()}k';
  if (n >= 10000) return '${(n / 1000).toStringAsFixed(1)}k';
  final s = n.toString();
  return s.length > 3 ? '${s.substring(0, s.length - 3)},${s.substring(s.length - 3)}' : s;
}

/// Root navigator, used to open screens after the tree above them changes.
final appNavigator = GlobalKey<NavigatorState>();
