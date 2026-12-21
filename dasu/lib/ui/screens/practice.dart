import 'package:material_ui/material_ui.dart';

import '../../data/content.dart';
import '../../data/progress.dart';
import '../../engine/engine.dart';
import '../../engine/planner.dart';
import '../../theme.dart';
import '../widgets/widgets.dart';
import 'lesson.dart';
import 'plan.dart';
import 'revise.dart';

class PracticeScreen extends StatefulWidget {
  final VoidCallback onAsk;
  const PracticeScreen({super.key, required this.onAsk});
  @override
  State<PracticeScreen> createState() => _PracticeScreenState();
}

class _PracticeScreenState extends State<PracticeScreen> {
  final p = Progress.instance;
  late String subject = p.focus;
  List<Unit>? units;
  List<({Unit unit, double mastery, String subject})> weak = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final u = await ContentRepo.instance.units(subject);
    final w = await weakUnits(p);
    if (mounted) setState(() {
      units = u;
      weak = w;
    });
  }

  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    final repo = ContentRepo.instance;
    final due = p.dueIds().length;
    final mine = p.subjects.isEmpty ? repo.subjects : repo.subjects.where((s) => p.subjects.contains(s.id)).toList();
    return ListView(padding: const EdgeInsets.fromLTRB(20, 20, 20, 60), children: [
      Constrained(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('Practice hub', style: DasuText.h1(pal.ink)),
                const SizedBox(height: 4),
                Text('No hearts needed here. Every session earns one back.', style: DasuText.body2(pal.soft)),
              ]),
            ),
            const Mascot(pose: 'determined', size: 100),
          ]),
          const SizedBox(height: 16),
          Row(children: [
            Expanded(
              child: _smallCard(
                icon: 'nav-plan',
                title: 'Board plan',
                sub: '${daysToFirstPaper(p, repo)} days left',
                onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => Scaffold(appBar: AppBar(), body: const PlanScreen()))),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: _smallCard(
                icon: 'revise',
                title: 'Last-minute',
                sub: 'Key facts sheet',
                onTap: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => ReviseScreen(subjectId: subject))),
              ),
            ),
          ]),
          const SizedBox(height: 12),
          _bigCard(
            color: DasuColors.brand,
            icon: 'bulb',
            title: 'Smart review',
            sub: due > 0 ? '$due questions are due today, spaced so you remember them for the exam.' : 'A mix of your weakest topics. Do one every day.',
            onTap: () async => LessonScreen.open(context, await reviewSession(p)),
          ),
          const SizedBox(height: 12),
          _bigCard(
            color: const Color(0xFFB66DF0),
            icon: 'nav-papers',
            title: 'Board booster: ${repo.subject(subject)?.short ?? ''}',
            sub: 'Most likely board questions, from the topics CISCE asked most in 2011 to 2026 papers. Weak topics come first.',
            onTap: () async => LessonScreen.open(context, await boardSession(p, subject: subject)),
          ),
          const SizedBox(height: 12),
          Row(children: [
            Expanded(
              child: _smallCard(
                icon: 'cross',
                title: 'Mistakes',
                sub: '${p.mistakes.length} to fix',
                onTap: p.mistakes.isEmpty ? null : () async => LessonScreen.open(context, await mistakesSession(p)),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: _smallCard(
                icon: 'target',
                title: 'Speed drill',
                sub: '2 minutes, ${repo.subject(subject)?.short ?? ''}',
                onTap: () async => LessonScreen.open(context, await drillSession(p, subject)),
              ),
            ),
          ]),
          if (weak.isNotEmpty) ...[
            const SectionTitle('Your weak spots'),
            for (final w in weak)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: TileCard(
                  onTap: () async => LessonScreen.open(context, await unitPractice(p, w.unit)),
                  child: Row(children: [
                    DIcon(repo.subject(w.subject)?.icon ?? 'star', size: 36),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(w.unit.title, style: DasuText.h3(pal.ink).copyWith(fontSize: 16)),
                        const SizedBox(height: 6),
                        DasuProgressBar(value: w.mastery, height: 10, color: w.mastery < .4 ? DasuColors.red : DasuColors.gold),
                      ]),
                    ),
                    const SizedBox(width: 12),
                    Text('${(w.mastery * 100).round()}%', style: DasuText.stat(pal.soft)),
                  ]),
                ),
              ),
          ],
          const SectionTitle('Practise by topic'),
          SizedBox(
            height: 48,
            child: ListView(scrollDirection: Axis.horizontal, children: [
              for (final s in mine)
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: ChoiceChip(
                    selected: subject == s.id,
                    showCheckmark: false,
                    avatar: DIcon(s.icon, size: 22),
                    label: Text(s.short, style: DasuText.body2(subject == s.id ? DasuColors.brandText : pal.ink)),
                    selectedColor: pal.dark ? DasuColors.brandNight : DasuColors.brandLight,
                    backgroundColor: pal.card,
                    side: BorderSide(color: subject == s.id ? DasuColors.brand : pal.line, width: 2),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                    onSelected: (_) {
                      setState(() {
                        subject = s.id;
                        units = null;
                      });
                      _load();
                    },
                  ),
                ),
            ]),
          ),
          const SizedBox(height: 10),
          if (units == null)
            const Padding(padding: EdgeInsets.all(30), child: Center(child: CircularProgressIndicator()))
          else
            for (final u in units!)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: TileCard(
                  onTap: () async => LessonScreen.open(context, await unitPractice(p, u)),
                  child: Row(children: [
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(u.title, style: DasuText.body1(pal.ink).copyWith(fontWeight: FontWeight.w900)),
                        const SizedBox(height: 2),
                        Text([
                          '${u.allQuestions.length} questions',
                          if (u.boardNote != null) u.boardNote!,
                        ].join(' · '), style: DasuText.small(u.boardRate >= .6 ? const Color(0xFF9B4BD9) : pal.soft).copyWith(fontWeight: u.boardRate >= .6 ? FontWeight.w800 : null)),
                        const SizedBox(height: 8),
                        DasuProgressBar(value: p.unitMastery(u.id), height: 8, color: repo.subject(subject)?.color ?? DasuColors.green),
                      ]),
                    ),
                    const SizedBox(width: 12),
                    const DIcon('node-dumbbell', size: 30, tint: DasuColors.brand),
                  ]),
                ),
              ),
        ]),
      ),
    ]);
  }

  Widget _bigCard({required Color color, required String icon, required String title, required String sub, VoidCallback? onTap}) {
    color = DasuColors.deep(color); // body text on the card needs 4.5:1
    return Pressable(
      label: title,
      onTap: onTap,
      child: MouseRegion(
        cursor: SystemMouseCursors.click,
        child: Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(18), boxShadow: [BoxShadow(color: DasuColors.darken(color, .12), offset: const Offset(0, 5))]),
          child: Row(children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(title, style: DasuText.h2(Colors.white)),
                const SizedBox(height: 6),
                Text(sub, style: DasuText.body2(Colors.white)),
                const SizedBox(height: 14),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 9),
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(12)),
                  child: Text('START', style: DasuText.button(color)),
                ),
              ]),
            ),
            DIcon(icon, size: 84),
          ]),
        ),
      ),
    );
  }

  Widget _smallCard({required String icon, required String title, required String sub, VoidCallback? onTap}) {
    final pal = Dasu.of(context);
    return Opacity(
      opacity: onTap == null ? .5 : 1,
      child: TileCard(
        onTap: onTap,
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          DIcon(icon, size: 40),
          const SizedBox(height: 10),
          Text(title, style: DasuText.h3(pal.ink)),
          Text(sub, style: DasuText.small(pal.soft)),
        ]),
      ),
    );
  }
}
