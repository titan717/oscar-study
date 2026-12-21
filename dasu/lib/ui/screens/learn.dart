import 'dart:math';

import 'package:flutter_svg/flutter_svg.dart';
import 'package:material_ui/material_ui.dart';

import '../../data/content.dart';
import '../../data/progress.dart';
import '../../engine/engine.dart';
import '../../services/services.dart';
import '../../theme.dart';
import '../widgets/widgets.dart';
import 'lesson.dart';

class LearnScreen extends StatefulWidget {
  final String subjectId;
  final VoidCallback onPickSubject;
  const LearnScreen({super.key, required this.subjectId, required this.onPickSubject});
  @override
  State<LearnScreen> createState() => _LearnScreenState();
}

class _LearnScreenState extends State<LearnScreen> {
  final p = Progress.instance;
  List<Unit>? units;
  String? openNode;
  final _scroll = ScrollController();
  final _activeKey = GlobalKey();
  bool _scrolled = false;
  int _bannerUnit = 0;
  final _unitKeys = <int, GlobalKey>{};

  @override
  void initState() {
    super.initState();
    _load();
    _scroll.addListener(_onScroll);
  }

  @override
  void didUpdateWidget(covariant LearnScreen old) {
    super.didUpdateWidget(old);
    if (old.subjectId != widget.subjectId) {
      units = null;
      _scrolled = false;
      _bannerUnit = 0;
      openNode = null;
      _load();
    }
  }

  Future<void> _load() async {
    final u = await ContentRepo.instance.units(widget.subjectId);
    if (!mounted) return;
    setState(() => units = u);
  }

  void _onScroll() {
    // Sticky banner shows the unit currently at the top of the viewport.
    var current = 0;
    for (final e in _unitKeys.entries) {
      final ctx = e.value.currentContext;
      if (ctx == null) continue;
      final box = ctx.findRenderObject() as RenderBox?;
      if (box == null || !box.attached) continue;
      final y = box.localToGlobal(Offset.zero).dy;
      if (y < 200) current = max(current, e.key);
    }
    if (current != _bannerUnit) setState(() => _bannerUnit = current);
  }

  void _scrollToActive() {
    if (_scrolled) return;
    _scrolled = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final ctx = _activeKey.currentContext;
      // Only scroll when the next lesson is off screen, so the Today card stays visible.
      final box = ctx?.findRenderObject() as RenderBox?;
      if (box != null && box.attached && box.localToGlobal(Offset.zero).dy < MediaQuery.sizeOf(ctx!).height * .7) return;
      if (ctx != null) Scrollable.ensureVisible(ctx, alignment: .4, duration: const Duration(milliseconds: 500), curve: Curves.easeOutCubic);
    });
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final meta = ContentRepo.instance.subject(widget.subjectId);
    final u = units;
    if (meta == null || u == null) return const Center(child: CircularProgressIndicator());
    return AnimatedBuilder(
      animation: p,
      builder: (context, _) {
        final path = buildPath(u, p);
        _scrollToActive();
        if (p.continueNext) {
          p.continueNext = false;
          _resumeNext(path);
        }
        final banner = path.isEmpty ? null : path[_bannerUnit.clamp(0, path.length - 1)];
        return Stack(children: [
          ListView.builder(
            controller: _scroll,
            padding: const EdgeInsets.fromLTRB(16, 108, 16, 120),
            itemCount: path.length + 2,
            itemBuilder: (context, i) {
              if (i == 0) return Constrained(max: 600, child: TodayCard(subjectId: widget.subjectId, units: u));
              i--;
              if (i == path.length) return _finale(meta);
              _unitKeys[i] = _unitKeys[i] ?? GlobalKey();
              return Constrained(max: 600, child: KeyedSubtree(key: _unitKeys[i], child: _unit(meta, path[i], i, i > 0 ? path[i - 1] : null)));
            },
          ),
          if (banner != null)
            Positioned(left: 16, right: 16, top: 12, child: Constrained(max: 600, child: _banner(meta, banner))),
        ]);
      },
    );
  }

  /// "Keep going" from the complete screen: open the next lesson on the path straight away.
  void _resumeNext(List<UnitPath> path) {
    PathNode? next;
    for (final up in path) {
      for (final n in up.nodes) {
        if (n.state == NodeState.active && n.kind != NodeKind.chest) next ??= n;
      }
    }
    if (next == null) return;
    final n = next;
    Future.delayed(const Duration(milliseconds: 450), () {
      if (!mounted) return;
      final s = switch (n.kind) {
        NodeKind.practice => practiceSession(n, p),
        NodeKind.test => unitTest(n, p),
        _ => lessonSession(n, p),
      };
      LessonScreen.open(context, s);
    });
  }

  Widget _banner(SubjectMeta meta, UnitPath up) {
    final c = meta.color;
    final lip = DasuColors.darken(c, .12);
    final on = DasuColors.on(c), onSoft = DasuColors.onSoft(c);
    return Container(
      constraints: const BoxConstraints(minHeight: 84),
      decoration: BoxDecoration(color: c, borderRadius: BorderRadius.circular(16), boxShadow: [BoxShadow(color: lip, offset: const Offset(0, 4))]),
      padding: const EdgeInsets.only(left: 18),
      child: Row(children: [
        Expanded(
          child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('${(up.unit.section ?? meta.name).toUpperCase()}, UNIT ${up.number}', maxLines: 1, overflow: TextOverflow.ellipsis, style: DasuText.small(onSoft).copyWith(fontWeight: FontWeight.w900, letterSpacing: .6)),
            const SizedBox(height: 2),
            Text(up.unit.title, maxLines: 1, overflow: TextOverflow.ellipsis, style: DasuText.h3(on).copyWith(fontSize: 20)),
            if (up.unit.boardNote != null && up.unit.boardRate >= .5)
              Padding(
                padding: const EdgeInsets.only(top: 3),
                child: Row(children: [
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 1),
                    decoration: BoxDecoration(color: on.withValues(alpha: .16), borderRadius: BorderRadius.circular(6)),
                    child: Text('BOARD FAVOURITE', style: DasuText.small(on).copyWith(fontSize: 12, fontWeight: FontWeight.w900, letterSpacing: .5)),
                  ),
                  const SizedBox(width: 6),
                  Flexible(child: Text(up.unit.boardShort!, maxLines: 1, overflow: TextOverflow.ellipsis, style: DasuText.small(onSoft).copyWith(fontSize: 12, fontWeight: FontWeight.w800))),
                ]),
              ),
          ]),
        ),
        Container(width: 2, height: 84, color: lip),
        InkWell(
          onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => GuideScreen(unit: up.unit, color: c, number: up.number))),
          borderRadius: const BorderRadius.horizontal(right: Radius.circular(16)),
          child: SizedBox(
            width: 78,
            child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
              DIcon('node-book', size: 30, tint: on),
              const SizedBox(height: 2),
              Text('GUIDE', style: DasuText.small(on).copyWith(fontWeight: FontWeight.w900, fontSize: 12)),
            ]),
          ),
        ),
      ]),
    );
  }

  static const _offsets = [0.0, 48.0, 78.0, 48.0, 0.0, -48.0, -78.0, -48.0];

  Widget _unit(SubjectMeta meta, UnitPath up, int ui, UnitPath? prev) {
    final pal = Dasu.of(context);
    final locked = up.nodes.first.state == NodeState.locked;
    final children = <Widget>[];
    // Divider between units
    if (ui > 0) {
      children.add(Padding(
        padding: const EdgeInsets.symmetric(vertical: 26),
        child: Row(children: [
          Expanded(child: Divider(color: pal.line, thickness: 2)),
          Padding(padding: const EdgeInsets.symmetric(horizontal: 12), child: Text(up.unit.title, style: DasuText.body2(pal.soft))),
          Expanded(child: Divider(color: pal.line, thickness: 2)),
        ]),
      ));
      if (locked && up.unit.allQuestions.length >= 8) {
        children.add(Center(
          child: Padding(
            padding: const EdgeInsets.only(bottom: 18),
            child: SizedBox(
              width: 220,
              child: ChunkyButton.outline(label: 'Jump here?', leading: const DIcon('xp', size: 20), onTap: () => LessonScreen.open(context, jumpTest(up.unit, p))),
            ),
          ),
        ));
      }
    }
    final mascotAt = up.nodes.length > 3 ? 2 : 1;
    for (var i = 0; i < up.nodes.length; i++) {
      final n = up.nodes[i];
      final dx = _offsets[(i + ui * 3) % _offsets.length];
      final isActive = n.state == NodeState.active;
      final node = _node(meta, n, isActive);
      final side = dx >= 0 ? -1 : 1;
      children.add(Padding(
        key: isActive ? _activeKey : null,
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: SizedBox(
          height: isActive ? 148 : 96,
          width: 440,
          child: Stack(alignment: Alignment.bottomCenter, clipBehavior: Clip.none, children: [
            if (i == mascotAt)
              Positioned(
                bottom: -10,
                left: side < 0 ? 10 : null,
                right: side > 0 ? 10 : null,
                child: Mascot(pose: up.done ? 'trophy' : (isActive ? 'wave' : (locked ? 'sleep' : 'read')), size: 128),
              ),
            Transform.translate(offset: Offset(dx, 0), child: node),
          ]),
        ),
      ));
      if (openNode == n.id) {
        children.add(Transform.translate(offset: Offset(dx * .4, 0), child: _popover(meta, n, up)));
      }
    }
    return Column(children: children);
  }

  Widget _node(SubjectMeta meta, PathNode n, bool active) {
    final pal = Dasu.of(context);
    final done = n.state == NodeState.done;
    final locked = n.state == NodeState.locked;
    final color = locked ? pal.locked : (done ? DasuColors.gold : meta.color);
    final lip = locked ? pal.lockedLip : DasuColors.darken(color, .13);
    final icon = switch (n.kind) {
      NodeKind.lesson => done ? 'node-check' : 'node-star',
      NodeKind.practice => 'node-dumbbell',
      NodeKind.test => 'node-trophy',
      NodeKind.chest => '',
    };
    Widget body;
    if (n.kind == NodeKind.chest) {
      body = SizedBox(width: 84, height: 84, child: Opacity(opacity: locked ? .4 : 1, child: DIcon(done ? 'chest-open' : 'chest', size: 84)));
    } else {
      body = _NodeButton(color: color, lip: lip, size: n.kind == NodeKind.test ? 82 : 74, child: SvgPicture.asset('assets/icons/$icon.svg', width: 38, height: 38, colorFilter: ColorFilter.mode(locked ? pal.mute : Colors.white, BlendMode.srcIn)));
    }
    final tap = () {
      Sfx.play('tap');
      if (n.kind == NodeKind.chest && n.state == NodeState.active) {
        _openChest(n);
        return;
      }
      setState(() => openNode = openNode == n.id ? null : n.id);
    };
    return GestureDetector(
      onTap: tap,
      child: MouseRegion(
        cursor: SystemMouseCursors.click,
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          if (active) _StartTip(color: meta.color, label: n.kind == NodeKind.chest ? 'OPEN' : (p.lessonsDone == 0 ? 'START HERE' : 'START')),
          if (active)
            _PulseRing(color: meta.color, child: body)
          else
            body,
        ]),
      ),
    );
  }

  void _openChest(PathNode n) async {
    final g = p.openChest(n.id);
    Sfx.play('chest');
    if (!mounted) return;
    final pal = Dasu.of(context);
    await showDialog(
      context: context,
      builder: (c) => Dialog(
        backgroundColor: pal.card,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24)),
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            const PopIn(child: DIcon('chest-open', size: 120)),
            const SizedBox(height: 12),
            Text('You found $g gems!', style: DasuText.h2(pal.ink)),
            const SizedBox(height: 8),
            Text('Spend gems in the shop on streak freezes and heart refills.', textAlign: TextAlign.center, style: DasuText.body2(pal.soft)),
            const SizedBox(height: 18),
            ChunkyButton(label: 'Collect', color: DasuColors.purpleDark, leading: const DIcon('gem', size: 22), onTap: () => Navigator.pop(c)),
          ]),
        ),
      ),
    );
  }

  Widget _popover(SubjectMeta meta, PathNode n, UnitPath up) {
    final pal = Dasu.of(context);
    final locked = n.state == NodeState.locked;
    final done = n.state == NodeState.done;
    final c = locked ? pal.raised : meta.color;
    final fg = locked ? pal.soft : Colors.white;
    final lessons = up.nodes.where((x) => x.kind == NodeKind.lesson).toList();
    final li = lessons.indexOf(n);
    final sub = switch (n.kind) {
      NodeKind.lesson => 'Lesson ${li + 1} of ${lessons.length}${done ? ' · done ${p.nodeCount(n.id)}×' : ''}',
      NodeKind.practice => 'Mixed questions from this unit, picked for you',
      NodeKind.test => 'Board-style questions. Pass it to finish the unit',
      NodeKind.chest => 'Finish the nodes before it to open',
    };
    final xp = n.kind == NodeKind.test ? 20 : 10;
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: PopIn(
        child: Container(
          width: 320,
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(color: c, borderRadius: BorderRadius.circular(16), border: locked ? Border.all(color: pal.line, width: 2) : null),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(n.title, style: DasuText.h3(fg)),
            const SizedBox(height: 4),
            Text(locked ? (n.kind == NodeKind.chest ? 'Complete the levels above to open this.' : '$sub. Not reached yet, but you can read the notes or start it anyway.') : sub, style: DasuText.body2(fg.withValues(alpha: .9))),
            const SizedBox(height: 14),
            // Nothing is locked away: notes are always readable and any lesson can be started.
            if (n.kind != NodeKind.chest)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: ChunkyButton(
                  label: 'Read notes',
                  color: locked ? pal.card : Colors.white.withValues(alpha: .18),
                  lip: locked ? pal.line : DasuColors.darken(meta.color, .2),
                  textColor: locked ? pal.ink : Colors.white,
                  onTap: () {
                    setState(() => openNode = null);
                    Navigator.of(context).push(MaterialPageRoute(builder: (_) => GuideScreen(unit: up.unit, color: meta.color, number: up.number, focus: n.lesson?.title)));
                  },
                ),
              ),
            if (n.kind != NodeKind.chest)
              ChunkyButton(
                label: done ? 'Practise +5 XP' : (locked ? 'Start anyway +$xp XP' : 'Start +$xp XP'),
                color: locked ? meta.color : Colors.white,
                lip: DasuColors.darken(meta.color, locked ? .2 : .12),
                textColor: locked ? Colors.white : meta.color,
                onTap: () {
                  setState(() => openNode = null);
                  final s = switch (n.kind) {
                    NodeKind.lesson => lessonSession(n, p),
                    NodeKind.practice => practiceSession(n, p),
                    NodeKind.test => unitTest(n, p),
                    NodeKind.chest => lessonSession(n, p),
                  };
                  LessonScreen.open(context, s);
                },
              )
            else if (locked)
              ChunkyButton(label: 'Locked', onTap: null),
          ]),
        ),
      ),
    );
  }

  Widget _finale(SubjectMeta meta) {
    final pal = Dasu.of(context);
    return Padding(
      padding: const EdgeInsets.only(top: 40),
      child: Column(children: [
        const DIcon('trophy', size: 96),
        const SizedBox(height: 10),
        Text('Finish ${meta.name} to earn its trophy', style: DasuText.body1(pal.soft), textAlign: TextAlign.center),
      ]),
    );
  }
}

class _NodeButton extends StatefulWidget {
  final Color color, lip;
  final double size;
  final Widget child;
  const _NodeButton({required this.color, required this.lip, required this.size, required this.child});
  @override
  State<_NodeButton> createState() => _NodeButtonState();
}

class _NodeButtonState extends State<_NodeButton> {
  bool down = false;
  @override
  Widget build(BuildContext context) {
    const depth = 7.0;
    return Listener(
      onPointerDown: (_) => setState(() => down = true),
      onPointerUp: (_) => setState(() => down = false),
      onPointerCancel: (_) => setState(() => down = false),
      child: SizedBox(
        width: widget.size,
        height: widget.size * .9 + depth,
        child: Stack(children: [
          Positioned(left: 0, right: 0, bottom: 0, height: widget.size * .9, child: DecoratedBox(decoration: BoxDecoration(color: widget.lip, borderRadius: BorderRadius.all(Radius.elliptical(widget.size, widget.size * .9))))),
          AnimatedPositioned(
            duration: const Duration(milliseconds: 60),
            left: 0,
            right: 0,
            top: down ? depth : 0,
            height: widget.size * .9,
            child: Container(
              decoration: BoxDecoration(color: widget.color, borderRadius: BorderRadius.all(Radius.elliptical(widget.size, widget.size * .9))),
              alignment: Alignment.center,
              child: Stack(alignment: Alignment.center, children: [
                Positioned(top: widget.size * .1, left: widget.size * .22, child: Container(width: widget.size * .2, height: widget.size * .1, decoration: BoxDecoration(color: Colors.white.withValues(alpha: .25), borderRadius: BorderRadius.circular(20)))),
                widget.child,
              ]),
            ),
          ),
        ]),
      ),
    );
  }
}

class _PulseRing extends StatefulWidget {
  final Color color;
  final Widget child;
  const _PulseRing({required this.color, required this.child});
  @override
  State<_PulseRing> createState() => _PulseRingState();
}

class _PulseRingState extends State<_PulseRing> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1600))..repeat();
  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _c,
      builder: (context, child) => CustomPaint(painter: _RingPainter(widget.color, _c.value, Dasu.of(context).line), child: child),
      child: Padding(padding: const EdgeInsets.all(9), child: widget.child),
    );
  }
}

class _RingPainter extends CustomPainter {
  final Color color, track;
  final double t;
  _RingPainter(this.color, this.t, this.track);
  @override
  void paint(Canvas canvas, Size s) {
    final r = Rect.fromLTWH(0, 0, s.width, s.height - 4);
    canvas.drawOval(r, Paint()
      ..color = track
      ..style = PaintingStyle.stroke
      ..strokeWidth = 7);
    canvas.drawArc(r, -pi / 2, pi * 2 * .25, false, Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..strokeWidth = 7);
    final pulse = Curves.easeOut.transform(t);
    canvas.drawOval(r.inflate(4 + pulse * 10), Paint()
      ..color = color.withValues(alpha: (1 - pulse) * .35)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 3);
  }

  @override
  bool shouldRepaint(covariant _RingPainter o) => o.t != t;
}

class _StartTip extends StatefulWidget {
  final Color color;
  final String label;
  const _StartTip({required this.color, required this.label});
  @override
  State<_StartTip> createState() => _StartTipState();
}

class _StartTipState extends State<_StartTip> with SingleTickerProviderStateMixin {
  late final AnimationController _c = AnimationController(vsync: this, duration: const Duration(milliseconds: 900))..repeat(reverse: true);
  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    return AnimatedBuilder(
      animation: _c,
      builder: (context, child) => Transform.translate(offset: Offset(0, -4 * Curves.easeInOut.transform(_c.value)), child: child),
      child: Column(children: [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
          decoration: BoxDecoration(color: pal.card, borderRadius: BorderRadius.circular(12), border: Border.all(color: pal.line, width: 2)),
          child: Text(widget.label, style: DasuText.button(widget.color)),
        ),
        CustomPaint(size: const Size(16, 8), painter: _TipTail(pal.card, pal.line)),
        const SizedBox(height: 2),
      ]),
    );
  }
}

class _TipTail extends CustomPainter {
  final Color fill, border;
  _TipTail(this.fill, this.border);
  @override
  void paint(Canvas canvas, Size s) {
    final path = Path()
      ..moveTo(0, -2)
      ..lineTo(s.width / 2, s.height)
      ..lineTo(s.width, -2);
    canvas.drawPath(path, Paint()..color = fill);
    canvas.drawPath(path, Paint()
      ..color = border
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

/// The unit guidebook: every concept card of the unit as readable notes.
class GuideScreen extends StatelessWidget {
  final Unit unit;
  final Color color;
  final int number;
  final String? focus; // lesson title to highlight
  const GuideScreen({super.key, required this.unit, required this.color, required this.number, this.focus});
  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    return Scaffold(
      appBar: AppBar(title: Text('Unit $number guide', style: DasuText.h3(pal.ink))),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 8, 20, 40),
        children: [
          Constrained(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(18)),
                child: Row(children: [
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(unit.title, style: DasuText.h2(DasuColors.on(color))),
                      const SizedBox(height: 4),
                      Text('${unit.lessons.length} lessons · ${unit.allQuestions.length} questions', style: DasuText.body2(DasuColors.onSoft(color))),
                    ]),
                  ),
                  const Mascot(pose: 'read', size: 90),
                ]),
              ),
              for (final l in unit.lessons) ...[
                SectionTitle(l.title == focus ? '${l.title}  ·  this lesson' : l.title),
                for (final c in l.cards)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 14),
                    child: Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(color: pal.card, borderRadius: BorderRadius.circular(16), border: Border.all(color: pal.line, width: 2)),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(c.title, style: DasuText.h3(pal.ink)),
                        const SizedBox(height: 10),
                        if (c.diagram != null) ...[Diagram(c.diagram!), const SizedBox(height: 12)],
                        RichBody(c.body, size: 16),
                      ]),
                    ),
                  ),
              ],
              if (unit.lessons.every((l) => l.cards.isEmpty)) Text('Notes for this unit are coming soon.', style: DasuText.body1(pal.soft)),
            ]),
          ),
        ],
      ),
    );
  }
}


/// Today's choice (autonomy): fading review first, the weakest chapter, or board questions.
/// Also shows whether the streak is safe, and the student's own if-then plan.
class TodayCard extends StatelessWidget {
  final String subjectId;
  final List<Unit> units;
  const TodayCard({super.key, required this.subjectId, required this.units});

  @override
  Widget build(BuildContext context) {
    final p = Progress.instance;
    final pal = Dasu.of(context);
    final due = p.dueIds().length;
    Unit? weak;
    var low = 2.0;
    for (final u in units) {
      final m = p.mastery[u.id];
      if (m != null && m < low) {
        low = m;
        weak = u;
      }
    }
    final safe = p.streakSafe;
    final headline = safe
        ? (p.goalMet ? 'Goal done. Anything now is a bonus.' : 'Streak safe today. ${p.dailyGoal - p.todayXp} XP to your goal.')
        : (p.anchor.isNotEmpty ? 'After ${p.anchor}: one lesson keeps your ${p.streak}-day streak.' : (p.streak > 0 ? 'One lesson keeps your ${p.streak}-day streak.' : 'One lesson starts a new streak.'));
    return Padding(
      padding: const EdgeInsets.only(bottom: 18),
      child: Container(
        padding: const EdgeInsets.fromLTRB(14, 12, 14, 14),
        decoration: BoxDecoration(color: pal.card, borderRadius: BorderRadius.circular(18), border: Border.all(color: safe ? DasuColors.green.withValues(alpha: .55) : pal.line, width: 2)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            AnimatedSwitcher(
              duration: const Duration(milliseconds: 300),
              child: safe
                  ? Container(key: const ValueKey('s'), width: 26, height: 26, decoration: const BoxDecoration(color: DasuColors.green, shape: BoxShape.circle), child: const Glyph('ui-check', color: Colors.white, size: 18))
                  : DIcon(p.streak > 0 ? 'streak' : 'streak-off', key: const ValueKey('n'), size: 26),
            ),
            const SizedBox(width: 10),
            Expanded(child: Text(headline, style: DasuText.body2(pal.ink).copyWith(fontWeight: FontWeight.w800))),
          ]),
          const SizedBox(height: 12),
          Row(children: [
            Expanded(child: _choice(context, 'memory', due > 0 ? '$due fading' : 'Review', due > 0 ? 'Recall them' : 'Smart mix', DasuColors.brand, () async => LessonScreen.open(context, await reviewSession(p)))),
            const SizedBox(width: 8),
            Expanded(child: _choice(context, 'target', 'Weak spot', weak == null ? 'After 1 lesson' : weak.title, DasuColors.red, weak == null ? null : () async => LessonScreen.open(context, await unitPractice(p, weak!)))),
            const SizedBox(width: 8),
            Expanded(child: _choice(context, 'nav-papers', 'Board Qs', 'Most likely', DasuColors.gold, () async => LessonScreen.open(context, await boardSession(p, subject: subjectId)))),
          ]),
        ]),
      ),
    );
  }

  Widget _choice(BuildContext context, String icon, String title, String sub, Color c, Future<void> Function()? onTap) {
    final pal = Dasu.of(context);
    final locked = onTap == null;
    // A locked tile is neutral grey with a lock, never a pale version of its colour (that reads as an error).
    return Semantics(
      button: !locked,
      label: '$title. $sub${locked ? '. Locked' : ''}',
      excludeSemantics: true,
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: locked
            ? null
            : () {
                Sfx.play('tap');
                onTap();
              },
        child: Container(
          constraints: const BoxConstraints(minHeight: 84),
          padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 6),
          decoration: BoxDecoration(
            color: locked ? pal.raised : c.withValues(alpha: pal.dark ? .16 : .08),
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: locked ? pal.line : c.withValues(alpha: .4), width: 2),
          ),
          child: Column(children: [
            locked ? DIcon('lock', size: 26, tint: pal.mute) : DIcon(icon, size: 30),
            SizedBox(height: locked ? 8 : 4),
            Text(title, maxLines: 1, overflow: TextOverflow.ellipsis, style: DasuText.small(locked ? pal.soft : pal.ink).copyWith(fontWeight: FontWeight.w900)),
            Text(sub, maxLines: 1, overflow: TextOverflow.ellipsis, style: DasuText.small(pal.soft).copyWith(fontSize: 12)),
          ]),
        ),
      ),
    );
  }
}
