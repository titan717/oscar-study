import 'dart:async';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:pdfrx/pdfrx.dart';

import '../../data/progress.dart';
import '../../theme.dart';
import '../widgets/widgets.dart';
import 'ask.dart';

/// One bundled official CISCE document.
class PaperDoc {
  final String asset, subject, kind, title;
  final int? year;
  PaperDoc(this.asset, this.subject, this.kind, this.title, this.year);

  String get id => asset.split('/').last.replaceAll('.pdf', '');
  String get icon => switch (subject) {
        'history-civics' => 'subj-history',
        'regulations' || 'prescribed-books' => 'nav-learn',
        _ => 'subj-$subject',
      };

  /// Exam length in minutes, as printed on the CISCE papers.
  int get minutes => switch (subject) { 'mathematics' => 150, 'computer' => 120, 'literature' || 'english' => 120, _ => 120 };

  static const names = {
    'mathematics': 'Mathematics',
    'physics': 'Physics',
    'chemistry': 'Chemistry',
    'biology': 'Biology',
    'history-civics': 'History & Civics',
    'geography': 'Geography',
    'english': 'English Language',
    'literature': 'Literature in English',
    'computer': 'Computer Applications',
    'commerce': 'Commercial Studies',
    'economics': 'Economic Applications',
    'hindi': 'Hindi',
  };

  static PaperDoc parse(String asset) {
    final id = asset.split('/').last.replaceAll('.pdf', '');
    if (id == 'regulations') return PaperDoc(asset, id, 'guide', 'Regulations & syllabus rules', null);
    if (id == 'prescribed-books') return PaperDoc(asset, id, 'guide', 'Prescribed books, 2027', null);
    final m = RegExp(r'^(.+?)-(\d{4})-specimen$').firstMatch(id);
    if (m != null) {
      final s = m.group(1)!;
      return PaperDoc(asset, s, 'specimen', '${names[s] ?? s} specimen', int.parse(m.group(2)!));
    }
    if (id.endsWith('-specimen')) {
      final s = id.replaceAll('-specimen', '');
      return PaperDoc(asset, s, 'specimen', '${names[s] ?? s} specimen', null);
    }
    if (id.endsWith('-syllabus')) {
      final s = id.replaceAll('-syllabus', '');
      return PaperDoc(asset, s, 'syllabus', '${names[s] ?? s} syllabus', null);
    }
    return PaperDoc(asset, id, 'guide', id, null);
  }

  static Future<List<PaperDoc>> all() async {
    final manifest = await AssetManifest.loadFromAssetBundle(rootBundle);
    final list = manifest.listAssets().where((a) => a.startsWith('assets/papers/') && a.endsWith('.pdf')).map(parse).toList();
    list.sort((a, b) {
      final y = (b.year ?? 0).compareTo(a.year ?? 0);
      return y != 0 ? y : a.title.compareTo(b.title);
    });
    return list;
  }
}

class PapersScreen extends StatefulWidget {
  const PapersScreen({super.key});
  @override
  State<PapersScreen> createState() => _PapersScreenState();
}

class _PapersScreenState extends State<PapersScreen> {
  List<PaperDoc>? docs;
  String tab = 'specimen';

  @override
  void initState() {
    super.initState();
    PaperDoc.all().then((d) {
      if (mounted) setState(() => docs = d);
    });
  }

  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    final p = Progress.instance;
    final shown = (docs ?? []).where((d) => d.kind == tab).toList();
    return ListView(padding: const EdgeInsets.fromLTRB(20, 20, 20, 60), children: [
      Constrained(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('Official papers', style: DasuText.h1(pal.ink)),
                const SizedBox(height: 4),
                Text('CISCE specimen papers with marking schemes and syllabuses. They are stored in the app, so they work offline.', style: DasuText.body2(pal.soft)),
              ]),
            ),
            const Mascot(pose: 'read', size: 96),
          ]),
          const SizedBox(height: 16),
          Row(children: [
            for (final t in const [('specimen', 'Specimens'), ('syllabus', 'Syllabus'), ('guide', 'Guides')])
              Padding(
                padding: const EdgeInsets.only(right: 8),
                child: _Tab(label: t.$2, on: tab == t.$1, onTap: () => setState(() => tab = t.$1)),
              ),
          ]),
          const SizedBox(height: 14),
          if (docs == null)
            const Padding(padding: EdgeInsets.all(40), child: Center(child: CircularProgressIndicator()))
          else if (shown.isEmpty)
            Padding(
              padding: const EdgeInsets.all(30),
              child: Text('These documents arrive with the next content update.', style: DasuText.body2(pal.soft), textAlign: TextAlign.center),
            )
          else
            for (final d in shown)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: TileCard(
                  onTap: () => PaperViewer.open(context, d),
                  child: Row(children: [
                    DIcon(d.icon, size: 44),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(d.title, style: DasuText.body1(pal.ink).copyWith(fontWeight: FontWeight.w900)),
                        Text(
                          [if (d.year != null) 'ICSE ${d.year}', if (d.kind == 'specimen') 'Question paper + marking scheme', if (d.kind == 'syllabus') 'Full syllabus', if (d.kind == 'guide') 'CISCE document'].join(' · '),
                          style: DasuText.small(pal.soft),
                        ),
                      ]),
                    ),
                    if (p.papersOpened.contains(d.id)) const DIcon('check', size: 24) else DIcon('node-paper', size: 26, tint: pal.mute),
                  ]),
                ),
              ),
        ]),
      ),
    ]);
  }
}

class _Tab extends StatelessWidget {
  final String label;
  final bool on;
  final VoidCallback onTap;
  const _Tab({required this.label, required this.on, required this.onTap});
  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    return GestureDetector(
      onTap: onTap,
      child: MouseRegion(
        cursor: SystemMouseCursors.click,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 150),
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 9),
          decoration: BoxDecoration(
            color: on ? (pal.dark ? const Color(0xFF1B3A4B) : DasuColors.skyLight) : pal.card,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: on ? DasuColors.sky : pal.line, width: 2),
          ),
          child: Text(label.toUpperCase(), style: DasuText.small(on ? DasuColors.skyDark : pal.soft).copyWith(fontWeight: FontWeight.w900, letterSpacing: .6)),
        ),
      ),
    );
  }
}

/// Native PDF viewer (PDFium) with an optional exam timer.
class PaperViewer extends StatefulWidget {
  final PaperDoc doc;
  const PaperViewer({super.key, required this.doc});

  static Future<void> open(BuildContext context, PaperDoc d) {
    Progress.instance.papersOpened.add(d.id);
    Progress.instance.save();
    return Navigator.of(context).push(MaterialPageRoute(builder: (_) => PaperViewer(doc: d)));
  }

  @override
  State<PaperViewer> createState() => _PaperViewerState();
}

class _PaperViewerState extends State<PaperViewer> {
  final ctl = PdfViewerController();
  Timer? timer;
  int? left; // seconds

  void _startTimer() {
    timer?.cancel();
    setState(() => left = widget.doc.minutes * 60);
    timer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (!mounted) return;
      setState(() => left = (left ?? 0) - 1);
      if ((left ?? 0) <= 0) {
        timer?.cancel();
        showDialog(
          context: context,
          builder: (_) => AlertDialog(
            title: const Text("Time's up"),
            content: const Text('Pens down. Check your answers against the marking scheme at the end of the paper.'),
            actions: [TextButton(onPressed: () => Navigator.pop(context), child: const Text('OK'))],
          ),
        );
      }
    });
  }

  @override
  void dispose() {
    timer?.cancel();
    super.dispose();
  }

  String _fmt(int s) => '${s ~/ 3600}:${((s % 3600) ~/ 60).toString().padLeft(2, '0')}:${(s % 60).toString().padLeft(2, '0')}';

  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    final d = widget.doc;
    return Scaffold(
      backgroundColor: pal.raised,
      appBar: AppBar(
        backgroundColor: pal.bg,
        surfaceTintColor: Colors.transparent,
        title: Text(d.title, style: DasuText.h3(pal.ink)),
        actions: [
          if (d.kind == 'specimen')
            left == null
                ? TextButton.icon(onPressed: _startTimer, icon: const DIcon('target', size: 22), label: Text('EXAM MODE', style: DasuText.small(DasuColors.skyDark).copyWith(fontWeight: FontWeight.w900)))
                : Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 8),
                    child: Center(child: Text(_fmt(left!), style: DasuText.stat(left! < 600 ? DasuColors.red : pal.ink))),
                  ),
          IconButton(
            tooltip: 'Ask Oscar about this paper',
            icon: const DIcon('oscar', size: 26),
            onPressed: () => AskScreen.openWith(context, 'I am working through the ${d.title}${d.year != null ? ' (ICSE ${d.year})' : ''}. ', about: 'The learner has the official CISCE document "${d.title}" open.'),
          ),
          const SizedBox(width: 6),
        ],
      ),
      body: PdfViewer.asset(
        d.asset,
        controller: ctl,
        params: PdfViewerParams(
          backgroundColor: pal.raised,
          loadingBannerBuilder: (context, done, total) => const Center(child: CircularProgressIndicator()),
        ),
      ),
    );
  }
}
