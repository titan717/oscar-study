import 'dart:async';

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:pdfrx/pdfrx.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../data/progress.dart';
import '../../theme.dart';
import '../widgets/widgets.dart';
import 'ask.dart';

/// One bundled official CISCE document.
class PaperDoc {
  final String asset, subject, kind, title;
  final int? year;

  /// Set for official documents that are not bundled yet; they open on cisce.org.
  final String? url;
  PaperDoc(this.asset, this.subject, this.kind, this.title, this.year, {this.url});

  String get id => asset.split('/').last.replaceAll('.pdf', '');
  bool get online => url != null;

  static const _up = 'https://cisce.org/wp-content/uploads';

  /// Official CISCE documents that are linked rather than bundled.
  static final remote = <PaperDoc>[
    PaperDoc('english-2027-specimen', 'english', 'specimen', 'English Language specimen', 2027, url: '$_up/2026/09/ICSE-2027-SPECIMEN-011-ENG1-QP-MS.pdf'),
    PaperDoc('computer-specimen', 'computer', 'specimen', 'Computer Applications specimen', null, url: '$_up/2022/10/Computer-Applications_Specimen_2020.pdf'),
    PaperDoc('english-syllabus', 'english', 'syllabus', 'English syllabus', null, url: '$_up/2025/03/2.-English.pdf'),
    PaperDoc('mathematics-syllabus', 'mathematics', 'syllabus', 'Mathematics syllabus', null, url: '$_up/2025/03/9.-Mathematics.pdf'),
    PaperDoc('physics-syllabus', 'physics', 'syllabus', 'Physics syllabus', null, url: '$_up/2025/03/10.-Physics.pdf'),
    PaperDoc('chemistry-syllabus', 'chemistry', 'syllabus', 'Chemistry syllabus', null, url: '$_up/2025/03/11.-Chemistry.pdf'),
    PaperDoc('biology-syllabus', 'biology', 'syllabus', 'Biology syllabus', null, url: '$_up/2025/03/12.-Biology.pdf'),
    PaperDoc('history-civics-syllabus', 'history-civics', 'syllabus', 'History & Civics syllabus', null, url: '$_up/2025/03/ICSE-History-Civics.pdf'),
    PaperDoc('commerce-syllabus', 'commerce', 'syllabus', 'Commercial Studies syllabus', null, url: '$_up/2025/03/14.-Commercial-Studies.pdf'),
    PaperDoc('computer-syllabus', 'computer', 'syllabus', 'Computer Applications syllabus', null, url: '$_up/2025/03/18.-Computer-Applications.pdf'),
    PaperDoc('economics-syllabus', 'economics', 'syllabus', 'Economic Applications syllabus', null, url: '$_up/2025/03/19.-Economic-Applications.pdf'),
    PaperDoc('regulations', 'regulations', 'guide', 'Regulations & syllabus rules', null, url: '$_up/2025/03/1.-Regulations.pdf'),
    PaperDoc('prescribed-books', 'prescribed-books', 'guide', 'Prescribed books', null, url: '$_up/2025/02/34.-Appendix-I-List-of-Prescribed-Books.pdf'),
  ];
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
    final have = list.map((d) => d.id).toSet();
    list.addAll(remote.where((d) => !have.contains(d.id)));
    list.sort((a, b) {
      final y = (b.year ?? 0).compareTo(a.year ?? 0);
      if (y != 0) return y;
      if (a.online != b.online) return a.online ? 1 : -1;
      return a.title.compareTo(b.title);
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
                Text('CISCE specimen papers with marking schemes work offline. Syllabuses and guides open on cisce.org.', style: DasuText.body2(pal.soft)),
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
              child: Text('Nothing here yet.', style: DasuText.body2(pal.soft), textAlign: TextAlign.center),
            )
          else
            for (final d in shown)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: TileCard(
                  onTap: () {
                    if (d.online) {
                      setState(() => p.papersOpened.add(d.id));
                      p.save();
                      launchUrl(Uri.parse(d.url!), mode: LaunchMode.externalApplication);
                    } else {
                      PaperViewer.open(context, d);
                    }
                  },
                  child: Row(children: [
                    DIcon(d.icon, size: 44),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(d.title, style: DasuText.body1(pal.ink).copyWith(fontWeight: FontWeight.w900)),
                        Text(
                          [if (d.year != null) 'ICSE ${d.year}', if (d.kind == 'specimen') 'Question paper + marking scheme', if (d.kind == 'syllabus') 'Full syllabus', if (d.kind == 'guide') 'CISCE document', if (d.online) 'Opens on cisce.org'].join(' · '),
                          style: DasuText.small(pal.soft),
                        ),
                      ]),
                    ),
                    if (p.papersOpened.contains(d.id)) const DIcon('check', size: 24) else if (d.online) Icon(Icons.open_in_new_rounded, size: 22, color: pal.mute) else Icon(Icons.chevron_right_rounded, size: 30, color: pal.mute),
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
