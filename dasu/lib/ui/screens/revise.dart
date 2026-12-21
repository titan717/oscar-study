import 'package:material_ui/material_ui.dart';

import '../../data/content.dart';
import '../../data/progress.dart';
import '../../engine/engine.dart';
import '../../theme.dart';
import '../widgets/widgets.dart';
import 'learn.dart';
import 'lesson.dart';

/// Key facts of one unit for a last-minute read: bold facts, formulas and
/// definitions pulled from every teaching card.
List<String> keyPoints(Unit u, {int max = 8}) {
  final out = <String>[];
  final seen = <String>{};
  for (final l in u.lessons) {
    for (final c in l.cards) {
      for (final raw in c.body.split('\n')) {
        final line = raw.trim().replaceFirst(RegExp(r'^[-•]\s*'), '');
        if (line.isEmpty) continue;
        final formula = line.startsWith(r'$ ');
        if (!formula && !line.contains('**')) continue;
        final key = line.toLowerCase();
        if (!seen.add(key)) continue;
        out.add(formula ? line : line);
      }
    }
  }
  // Formulas first in maths and science, then the rest in lesson order.
  out.sort((a, b) => (b.startsWith(r'$ ') ? 1 : 0).compareTo(a.startsWith(r'$ ') ? 1 : 0));
  return out.take(max).toList();
}

class ReviseScreen extends StatefulWidget {
  final String subjectId;
  const ReviseScreen({super.key, required this.subjectId});
  @override
  State<ReviseScreen> createState() => _ReviseScreenState();
}

class _ReviseScreenState extends State<ReviseScreen> {
  final p = Progress.instance;
  late String subject = widget.subjectId;
  List<Unit>? units;
  bool weakFirst = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final u = await ContentRepo.instance.units(subject);
    if (mounted) setState(() => units = u);
  }

  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    final repo = ContentRepo.instance;
    final s = repo.subject(subject);
    final list = [...?units];
    if (weakFirst) {
      list.sort((a, b) => p.unitMastery(a.id).compareTo(p.unitMastery(b.id)));
    } else {
      list.sort((a, b) => b.boardRate.compareTo(a.boardRate));
    }
    final mine = p.subjects.isEmpty ? repo.subjects : repo.subjects.where((x) => p.subjects.contains(x.id)).toList();
    return Scaffold(
      appBar: AppBar(title: Text('Last-minute revision', style: DasuText.h3(pal.ink))),
      body: ListView(padding: const EdgeInsets.fromLTRB(20, 8, 20, 60), children: [
        Constrained(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [
              const DIcon('revise', size: 64),
              const SizedBox(width: 12),
              Expanded(child: Text('The facts, formulas and definitions examiners look for, most-asked units first. Read it the night before and the morning of the paper.', style: DasuText.body2(pal.soft))),
            ]),
            const SizedBox(height: 12),
            SizedBox(
              height: 46,
              child: ListView(scrollDirection: Axis.horizontal, children: [
                for (final x in mine)
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: ChoiceChip(
                      selected: subject == x.id,
                      showCheckmark: false,
                      avatar: DIcon(x.icon, size: 20),
                      label: Text(x.short),
                      onSelected: (_) {
                        setState(() {
                          subject = x.id;
                          units = null;
                        });
                        _load();
                      },
                    ),
                  ),
              ]),
            ),
            const SizedBox(height: 10),
            Row(children: [
              Expanded(
                child: ChunkyButton(
                  label: 'QUICK-FIRE TEST',
                  color: DasuColors.gold,
                  textColor: DasuColors.ink,
                  onTap: () async => LessonScreen.open(context, await boardSession(p, subject: subject, n: 20)),
                ),
              ),
              const SizedBox(width: 10),
              ChoiceChip(label: Text(weakFirst ? 'Weakest first' : 'Most asked first'), selected: weakFirst, onSelected: (v) => setState(() => weakFirst = v)),
            ]),
            const SizedBox(height: 14),
            if (units == null)
              const Padding(padding: EdgeInsets.all(30), child: Center(child: CircularProgressIndicator()))
            else
              for (final u in list) _unit(pal, u, s),
          ]),
        ),
      ]),
    );
  }

  Widget _unit(Dasu pal, Unit u, SubjectMeta? s) {
    final pts = keyPoints(u);
    final m = p.unitMastery(u.id);
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(color: pal.card, borderRadius: BorderRadius.circular(16), border: Border.all(color: pal.line, width: 2), boxShadow: [BoxShadow(color: pal.line, offset: const Offset(0, 3))]),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Expanded(child: Text(u.title, style: DasuText.h3(pal.ink).copyWith(fontSize: 17))),
            if (u.boardNote != null)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(color: const Color(0xFFF3E5FF), borderRadius: BorderRadius.circular(8)),
                child: Text(u.boardNote!, style: DasuText.small(const Color(0xFF9B4BD9)).copyWith(fontWeight: FontWeight.w900, fontSize: 11)),
              ),
          ]),
          const SizedBox(height: 6),
          DasuProgressBar(value: m, height: 7, color: m < .4 ? DasuColors.red : (m < .7 ? DasuColors.gold : DasuColors.green)),
          const SizedBox(height: 10),
          if (pts.isEmpty) Text('Open the notes for this unit.', style: DasuText.small(pal.soft)),
          for (final t in pts)
            Padding(
              padding: const EdgeInsets.only(bottom: 6),
              child: t.startsWith(r'$ ')
                  ? RichBody(t, size: 14.5)
                  : Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Padding(padding: const EdgeInsets.only(top: 7, right: 8), child: Container(width: 6, height: 6, decoration: BoxDecoration(color: s?.color ?? DasuColors.brand, shape: BoxShape.circle))),
                      Expanded(child: RichBody(t, size: 14.5)),
                    ]),
            ),
          const SizedBox(height: 4),
          Row(children: [
            TextButton(
              onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => GuideScreen(unit: u, color: s?.color ?? DasuColors.brand, number: (units?.indexOf(u) ?? 0) + 1))),
              child: const Text('FULL NOTES'),
            ),
            TextButton(
              onPressed: () async => LessonScreen.open(context, await unitPractice(p, u)),
              child: const Text('PRACTISE'),
            ),
          ]),
        ]),
      ),
    );
  }
}
