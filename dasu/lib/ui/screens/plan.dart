import 'package:material_ui/material_ui.dart';

import '../../data/content.dart';
import '../../data/progress.dart';
import '../../engine/engine.dart';
import '../../engine/planner.dart';
import '../../services/notify.dart';
import '../../theme.dart';
import '../widgets/widgets.dart';
import 'lesson.dart';
import 'papers.dart';
import 'revise.dart';

const _months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const _wd = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
String fmtDate(DateTime d) => '${_wd[d.weekday - 1]} ${d.day} ${_months[d.month - 1]}';

/// Board study planner: countdown, syllabus done, an honest marks estimate and
/// a day-by-day timetable that is rebuilt from progress every time it opens.
class PlanScreen extends StatefulWidget {
  const PlanScreen({super.key});
  @override
  State<PlanScreen> createState() => _PlanScreenState();
}

class _PlanScreenState extends State<PlanScreen> {
  final p = Progress.instance;
  bool all = false;

  void _changed() {
    p.save();
    setState(() {});
    Notifier.instance.schedulePlan();
  }

  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    final repo = ContentRepo.instance;
    final status = syllabusStatus(p, repo);
    final plan = buildPlan(p, repo);
    final today = DateTime.now();
    final first = status.isEmpty ? null : status.first;
    final days = daysToFirstPaper(p, repo);
    final lessons = status.fold(0, (n, s) => n + s.lessons);
    final done = status.fold(0, (n, s) => n + s.lessonsDone);
    return ListView(padding: const EdgeInsets.fromLTRB(20, 20, 20, 60), children: [
      Constrained(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('Board plan', style: DasuText.h1(pal.ink)),
                const SizedBox(height: 4),
                Text('Built from your progress. It changes as you study.', style: DasuText.body2(pal.soft)),
              ]),
            ),
            const Mascot(pose: 'determined', size: 96),
          ]),
          const SizedBox(height: 14),
          _countdown(pal, days, first, done, lessons),
          if (plan.isNotEmpty) ...[
            const SectionTitle('Today'),
            _day(pal, plan.first, today: true),
          ],
          const SectionTitle('Honest marks estimate'),
          Text('An estimate from your answers, not a promise. Units you have not practised count as weak. Answer more board questions to narrow the range.', style: DasuText.small(pal.soft)),
          const SizedBox(height: 10),
          for (final s in status) _subjectRow(pal, s, today),
          const SectionTitle('Timetable'),
          for (final d in plan.skip(1).take(all ? plan.length : 10)) _day(pal, d),
          if (plan.length > 11)
            Padding(
              padding: const EdgeInsets.only(top: 6),
              child: ChunkyButton.outline(label: all ? 'SHOW LESS' : 'SHOW ALL ${plan.length} DAYS', onTap: () => setState(() => all = !all)),
            ),
          const SectionTitle('My study habit'),
          _habit(pal),
          const SectionTitle('Settings'),
          _settings(pal),
        ]),
      ),
    ]);
  }

  Widget _countdown(Dasu pal, int days, SubjectStatus? first, int done, int lessons) {
    final pct = lessons == 0 ? 0.0 : done / lessons;
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(color: DasuColors.red, borderRadius: BorderRadius.circular(18), boxShadow: const [BoxShadow(color: DasuColors.redDark, offset: Offset(0, 5))]),
      child: Row(children: [
        Column(children: [
          Text('$days', style: DasuText.h1(Colors.white).copyWith(fontSize: 54, height: 1)),
          Text(days == 1 ? 'DAY LEFT' : 'DAYS LEFT', style: DasuText.small(Colors.white).copyWith(fontWeight: FontWeight.w900, letterSpacing: 1)),
        ]),
        const SizedBox(width: 18),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(first == null ? 'Pick subjects first' : 'First paper: ${first.subject.short}, ${fmtDate(first.paper)}', style: DasuText.body2(Colors.white).copyWith(fontWeight: FontWeight.w900)),
            const SizedBox(height: 8),
            DasuProgressBar(value: pct, height: 12, color: DasuColors.gold),
            const SizedBox(height: 6),
            Text('Syllabus covered: ${(pct * 100).round()}% ($done of $lessons lessons)', style: DasuText.small(Colors.white.withValues(alpha: .95))),
          ]),
        ),
        const SizedBox(width: 8),
        const DIcon('nav-plan', size: 56),
      ]),
    );
  }

  Widget _subjectRow(Dasu pal, SubjectStatus s, DateTime today) {
    final pr = predict(s);
    final dl = s.daysLeft(today);
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: TileCard(
        onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => ReviseScreen(subjectId: s.subject.id))),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            DIcon(s.subject.icon, size: 34),
            const SizedBox(width: 10),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(s.subject.short, style: DasuText.h3(pal.ink).copyWith(fontSize: 16)),
                Text('${fmtDate(s.paper)} · ${dl < 0 ? 'paper over' : 'in $dl days'}', style: DasuText.small(pal.soft)),
              ]),
            ),
            if (pr.ready)
              Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                Text('${pr.low}–${pr.high}%', style: DasuText.stat(_tone(pr.mid!))),
                Text('likely ${pr.mid}%', style: DasuText.small(pal.soft)),
              ])
            else
              Text('Need data', style: DasuText.small(pal.soft).copyWith(fontWeight: FontWeight.w900)),
          ]),
          const SizedBox(height: 8),
          DasuProgressBar(value: s.syllabus, height: 9, color: s.subject.color),
          const SizedBox(height: 4),
          Text('${(s.syllabus * 100).round()}% of lessons done · ${s.answered} answered${pr.ready ? '' : ' · ${pr.note}'}', style: DasuText.small(pal.soft)),
        ]),
      ),
    );
  }

  Color _tone(int pct) => pct >= 80 ? DasuColors.greenDark : (pct >= 60 ? DasuColors.goldDark : DasuColors.redDark);

  Widget _day(Dasu pal, PlanDay d, {bool today = false}) {
    final head = Row(children: [
      Text(today ? 'Today · ${fmtDate(d.date)}' : fmtDate(d.date), style: DasuText.body2(pal.ink).copyWith(fontWeight: FontWeight.w900)),
      const Spacer(),
      if (d.exam != null)
        _pill('PAPER: ${d.exam!.toUpperCase()}', DasuColors.red)
      else if (d.rest)
        _pill('REST', DasuColors.mute)
      else
        Text('${d.minutes} min', style: DasuText.small(pal.soft).copyWith(fontWeight: FontWeight.w900)),
    ]);
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: pal.card,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: today ? DasuColors.brand : pal.line, width: 2),
          boxShadow: [BoxShadow(color: today ? DasuColors.brandDark : pal.line, offset: const Offset(0, 3))],
        ),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          head,
          for (final t in d.tasks)
            InkWell(
              borderRadius: BorderRadius.circular(10),
              onTap: () => _start(t),
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 6),
                child: Row(children: [
                  DIcon(t.subject.icon, size: 26),
                  const SizedBox(width: 10),
                  Expanded(child: Text(t.title, style: DasuText.body2(pal.ink), maxLines: 2, overflow: TextOverflow.ellipsis)),
                  const SizedBox(width: 8),
                  DIcon(_icon(t.kind), size: 24, tint: t.kind == TaskKind.lastMinute || t.kind == TaskKind.revise ? null : DasuColors.brand),
                ]),
              ),
            ),
        ]),
      ),
    );
  }

  String _icon(TaskKind k) => switch (k) {
        TaskKind.learn => 'node-book',
        TaskKind.practice => 'node-dumbbell',
        TaskKind.board => 'node-star',
        TaskKind.revise => 'bulb',
        TaskKind.paper => 'node-paper',
        TaskKind.lastMinute => 'revise',
      };

  Widget _pill(String s, Color c) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        decoration: BoxDecoration(color: c, borderRadius: BorderRadius.circular(8)),
        child: Text(s, style: DasuText.small(Colors.white).copyWith(fontWeight: FontWeight.w900, fontSize: 11)),
      );

  Future<void> _start(PlanTask t) async {
    final nav = Navigator.of(context);
    switch (t.kind) {
      case TaskKind.learn:
        final units = await ContentRepo.instance.units(t.subject.id);
        final path = buildPath(units, p);
        PathNode? node;
        for (final up in path) {
          if (up.unit.id != t.unit?.id) continue;
          for (final n in up.nodes) {
            if (n.kind == NodeKind.lesson && n.state != NodeState.done) {
              node = n;
              break;
            }
          }
        }
        if (node == null || !mounted) return;
        await LessonScreen.open(context, lessonSession(node, p));
      case TaskKind.practice:
        final u = t.unit == null ? null : await ContentRepo.instance.unit(t.unit!.id);
        if (!mounted) return;
        await LessonScreen.open(context, u == null ? await boardSession(p, subject: t.subject.id) : await unitPractice(p, u));
      case TaskKind.board:
        if (!mounted) return;
        await LessonScreen.open(context, await boardSession(p, subject: t.subject.id));
      case TaskKind.revise:
        if (!mounted) return;
        await LessonScreen.open(context, p.mistakes.isEmpty ? await reviewSession(p) : await mistakesSession(p));
      case TaskKind.paper:
        await nav.push(MaterialPageRoute(builder: (_) => Scaffold(appBar: AppBar(title: const Text('Past papers')), body: const PapersScreen())));
      case TaskKind.lastMinute:
        await nav.push(MaterialPageRoute(builder: (_) => ReviseScreen(subjectId: t.subject.id)));
    }
    if (mounted) setState(() {});
  }

  static const _anchors = ['school', 'tuition', 'snacks', 'homework', 'dinner', 'my morning tea'];

  /// Implementation intention: "After [anchor], I will do one Dasu lesson at [time]".
  /// Reminders quote the student's own plan back to them.
  Widget _habit(Dasu pal) {
    final h = p.reminderMinute ~/ 60, m = p.reminderMinute % 60;
    final time = '${h.toString().padLeft(2, '0')}:${m.toString().padLeft(2, '0')}';
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: pal.card, borderRadius: BorderRadius.circular(16), border: Border.all(color: pal.line, width: 2)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(p.anchor.isEmpty ? 'Pick a moment you already have every day. Linking study to it makes it automatic.' : 'After ${p.anchor}, I will do one Dasu lesson at $time.',
            style: DasuText.body2(pal.ink).copyWith(fontWeight: FontWeight.w900)),
        const SizedBox(height: 10),
        Wrap(spacing: 6, runSpacing: 6, children: [
          for (final a in _anchors)
            ChoiceChip(
              label: Text('After $a'),
              selected: p.anchor == a,
              showCheckmark: false,
              onSelected: (v) {
                p.anchor = v ? a : '';
                _changed();
              },
            ),
        ]),
        const SizedBox(height: 14),
        Row(children: [
          const DIcon('freeze', size: 30),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
                p.pausedTomorrow ? 'Tomorrow is a planned rest day. Your streak is safe.' : 'Need a day off? Plan a rest day and keep your streak (${2 - p.pausesThisMonth} left this month).',
                style: DasuText.small(pal.soft)),
          ),
          const SizedBox(width: 8),
          TextButton(
            onPressed: (p.pausedTomorrow || p.pausesThisMonth < 2)
                ? () {
                    p.togglePauseTomorrow();
                    setState(() {});
                  }
                : null,
            child: Text(p.pausedTomorrow ? 'UNDO' : 'REST TOMORROW'),
          ),
        ]),
        const SizedBox(height: 4),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          value: p.leaguesOn,
          activeThumbColor: DasuColors.green,
          title: Text('Weekly leagues', style: DasuText.body2(pal.ink).copyWith(fontWeight: FontWeight.w900)),
          subtitle: Text('Off means you only compete with your own last week', style: DasuText.small(pal.soft)),
          onChanged: (v) {
            p.leaguesOn = v;
            _changed();
          },
        ),
      ]),
    );
  }

  Widget _settings(Dasu pal) {
    final h = p.reminderMinute ~/ 60, m = p.reminderMinute % 60;
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: pal.card, borderRadius: BorderRadius.circular(16), border: Border.all(color: pal.line, width: 2)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text('Study time per day: ${p.hoursPerDay.toStringAsFixed(p.hoursPerDay % 1 == 0 ? 0 : 1)} h', style: DasuText.body2(pal.ink).copyWith(fontWeight: FontWeight.w900)),
        Slider(value: p.hoursPerDay, min: .5, max: 8, divisions: 15, activeColor: DasuColors.brand, onChanged: (v) => setState(() => p.hoursPerDay = v), onChangeEnd: (_) => _changed()),
        const SizedBox(height: 6),
        Text('Rest days', style: DasuText.body2(pal.ink).copyWith(fontWeight: FontWeight.w900)),
        const SizedBox(height: 6),
        Wrap(spacing: 6, runSpacing: 6, children: [
          for (var i = 1; i <= 7; i++)
            FilterChip(
              label: Text(_wd[i - 1]),
              selected: p.restDays.contains(i),
              showCheckmark: false,
              onSelected: (v) {
                v ? p.restDays.add(i) : p.restDays.remove(i);
                _changed();
              },
            ),
        ]),
        const SizedBox(height: 10),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          value: p.remindersOn,
          activeThumbColor: DasuColors.green,
          title: Text('Daily study reminder', style: DasuText.body2(pal.ink).copyWith(fontWeight: FontWeight.w900)),
          subtitle: Text('Tells you what to study today and how many days are left', style: DasuText.small(pal.soft)),
          onChanged: (v) async {
            p.remindersOn = v;
            if (v) await Notifier.instance.requestPermission();
            _changed();
          },
        ),
        ListTile(
          contentPadding: EdgeInsets.zero,
          title: Text('Reminder time', style: DasuText.body2(pal.ink).copyWith(fontWeight: FontWeight.w900)),
          trailing: Text('${h.toString().padLeft(2, '0')}:${m.toString().padLeft(2, '0')}', style: DasuText.stat(Dasu.of(context).accent)),
          onTap: () async {
            final t = await showTimePicker(context: context, initialTime: TimeOfDay(hour: h, minute: m));
            if (t == null) return;
            p.reminderMinute = t.hour * 60 + t.minute;
            _changed();
          },
        ),
        ListTile(
          contentPadding: EdgeInsets.zero,
          title: Text('First board paper', style: DasuText.body2(pal.ink).copyWith(fontWeight: FontWeight.w900)),
          subtitle: Text('ICSE 2027 starts Mon 15 Feb (CISCE timetable). Change it if your year is different.', style: DasuText.small(pal.soft)),
          trailing: Text(fmtDate(p.examStart), style: DasuText.stat(Dasu.of(context).accent)),
          onTap: () async {
            final d = await showDatePicker(context: context, initialDate: p.examStart, firstDate: DateTime(2026), lastDate: DateTime(2030, 12, 31));
            if (d == null) return;
            p.examDate = '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
            _changed();
          },
        ),
      ]),
    );
  }
}
