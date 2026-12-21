import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;
import 'package:material_ui/material_ui.dart';
import 'package:path_provider/path_provider.dart';
import 'package:pdfrx/pdfrx.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../data/content.dart';
import '../../data/progress.dart';
import '../../engine/engine.dart';
import 'lesson.dart';
import '../../services/services.dart';
import '../../theme.dart';
import '../widgets/widgets.dart';
import 'ask.dart';

/// One official CISCE document: bundled in the app, a past paper that is
/// downloaded on first open and kept offline, or a link to cisce.org.
class PaperDoc {
  final String asset, subject, kind, title;
  final int? year;

  /// Set for documents that open on cisce.org.
  final String? url;

  /// Set for past papers that are downloaded on demand.
  final String? remote;
  final int pages, bytes;
  final String? note, source;

  PaperDoc(this.asset, this.subject, this.kind, this.title, this.year, {this.url, this.remote, this.pages = 0, this.bytes = 0, this.note, this.source});

  String get id => asset.split('/').last.replaceAll('.pdf', '');
  bool get online => url != null;
  bool get downloadable => remote != null;
  String get icon => switch (subject) {
        'history-civics' => 'subj-history',
        'regulations' || 'prescribed-books' => 'nav-learn',
        _ => 'subj-$subject',
      };
  String get name => names[subject] ?? subject;

  /// Exam length in minutes, as printed on the CISCE papers.
  int get minutes {
    if (note == 'Semester 2') return 90;
    return switch (subject) { 'mathematics' => (year ?? 0) >= 2026 ? 180 : 150, 'hindi' => 180, _ => 120 };
  }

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
    'economics': 'Economics',
    'hindi': 'Hindi',
  };

  static const _up = 'https://cisce.org/wp-content/uploads';

  /// Official CISCE documents that are linked rather than bundled.
  static final remoteLinks = <PaperDoc>[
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

  static PaperDoc parse(String asset) {
    final id = asset.split('/').last.replaceAll('.pdf', '');
    if (id == 'regulations') return PaperDoc(asset, id, 'guide', 'Regulations & syllabus rules', null);
    if (id == 'prescribed-books') return PaperDoc(asset, id, 'guide', 'Prescribed books, 2027', null);
    var m = RegExp(r'^(.+)-(\d{4})-specimen$').firstMatch(id);
    if (m != null) {
      final s = m.group(1)!;
      return PaperDoc(asset, s, 'specimen', '${names[s] ?? s} specimen', int.parse(m.group(2)!));
    }
    m = RegExp(r'^(.+)-specimen$').firstMatch(id);
    if (m != null) {
      final s = m.group(1)!;
      return PaperDoc(asset, s, 'specimen', '${names[s] ?? s} specimen', null);
    }
    m = RegExp(r'^(.+)-syllabus$').firstMatch(id);
    if (m != null) {
      final s = m.group(1)!;
      return PaperDoc(asset, s, 'syllabus', '${names[s] ?? s} syllabus', null);
    }
    return PaperDoc(asset, id, 'guide', id, null);
  }

  static List<PaperDoc>? _cache;

  static Future<List<PaperDoc>> all() async {
    if (_cache != null) return _cache!;
    final manifest = await AssetManifest.loadFromAssetBundle(rootBundle);
    final list = manifest.listAssets().where((a) => a.startsWith('assets/papers/') && a.endsWith('.pdf')).map(parse).toList();
    final have = list.map((d) => d.id).toSet();
    list.addAll(remoteLinks.where((d) => !have.contains(d.id)));
    try {
      final j = jsonDecode(await rootBundle.loadString('assets/papers/pyq.json')) as Map<String, dynamic>;
      final base = j['base'] as String;
      for (final p in (j['papers'] as List)) {
        final s = p['subject'] as String;
        list.add(PaperDoc(p['file'], s, 'pyq', '${names[s] ?? s} ${p['year']}', p['year'],
            remote: '$base${p['file']}', pages: p['pages'] ?? 0, bytes: p['bytes'] ?? 0, note: p['note'], source: p['source']));
      }
    } catch (_) {}
    list.sort((a, b) {
      final y = (b.year ?? 0).compareTo(a.year ?? 0);
      if (y != 0) return y;
      if (a.online != b.online) return a.online ? 1 : -1;
      return a.title.compareTo(b.title);
    });
    return _cache = list;
  }
}

/// Keeps downloaded past papers in the app support folder so they open
/// instantly and work offline.
class PaperStore {
  PaperStore._();
  static final instance = PaperStore._();
  Directory? _dir;
  final progress = <String, ValueNotifier<double>>{};

  Future<Directory> dir() async {
    if (_dir != null) return _dir!;
    final d = Directory('${(await getApplicationSupportDirectory()).path}/papers');
    await d.create(recursive: true);
    return _dir = d;
  }

  Future<File> file(PaperDoc d) async => File('${(await dir()).path}/${d.asset}');

  final Set<String> _saved = {};
  bool isSaved(PaperDoc d) => _saved.contains(d.asset);

  Future<void> scan() async {
    try {
      final d = await dir();
      _saved
        ..clear()
        ..addAll(d.listSync().whereType<File>().map((f) => f.uri.pathSegments.last).where((n) => n.endsWith('.pdf')));
    } catch (_) {}
  }

  /// Downloads a paper, reporting progress from 0 to 1. Safe to call twice.
  Future<File> fetch(PaperDoc d) async {
    final f = await file(d);
    if (await f.exists()) return f;
    final note = progress.putIfAbsent(d.asset, () => ValueNotifier(0));
    final client = http.Client();
    try {
      final res = await client.send(http.Request('GET', Uri.parse(d.remote!))).timeout(const Duration(seconds: 30));
      if (res.statusCode != 200) throw HttpException('HTTP ${res.statusCode}');
      final total = res.contentLength ?? d.bytes;
      final tmp = File('${f.path}.part');
      final sink = tmp.openWrite();
      var got = 0;
      await for (final chunk in res.stream) {
        sink.add(chunk);
        got += chunk.length;
        if (total > 0) note.value = (got / total).clamp(0, 1);
      }
      await sink.close();
      await tmp.rename(f.path);
      _saved.add(d.asset);
      note.value = 1;
      return f;
    } finally {
      client.close();
      progress.remove(d.asset);
    }
  }

  Future<void> remove(PaperDoc d) async {
    final f = await file(d);
    if (await f.exists()) await f.delete();
    _saved.remove(d.asset);
  }
}

String _mb(int bytes) => bytes >= 1 << 20 ? '${(bytes / (1 << 20)).toStringAsFixed(1)} MB' : '${(bytes / 1024).round()} KB';

class PapersScreen extends StatefulWidget {
  const PapersScreen({super.key});
  @override
  State<PapersScreen> createState() => _PapersScreenState();
}

class _PapersScreenState extends State<PapersScreen> {
  void _refresh() => setState(() {});
  List<PaperDoc>? docs;
  String tab = 'model';
  String? subject;
  bool savingAll = false;

  @override
  void initState() {
    super.initState();
    Future.wait([PaperDoc.all(), PaperStore.instance.scan()]).then((r) {
      if (!mounted) return;
      final list = r[0] as List<PaperDoc>;
      // Start on the learner's first subject that has past papers.
      final first = ContentRepo.instance.subjects.map((s) => s.id).firstWhere((s) => list.any((d) => d.kind == 'pyq' && d.subject == s), orElse: () => 'mathematics');
      setState(() {
        docs = list;
        subject = first;
      });
    });
  }

  Future<void> _open(PaperDoc d) async {
    final p = Progress.instance;
    if (d.online) {
      setState(() => p.papersOpened.add(d.id));
      p.save();
      launchUrl(Uri.parse(d.url!), mode: LaunchMode.externalApplication);
      return;
    }
    if (d.downloadable && !PaperStore.instance.isSaved(d)) {
      setState(() {});
      try {
        await PaperStore.instance.fetch(d);
      } catch (_) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Could not download the paper. Check your connection and try again.')));
        setState(() {});
        return;
      }
      if (!mounted) return;
      setState(() {});
    }
    if (!mounted) return;
    await PaperViewer.open(context, d);
    if (mounted) setState(() {});
  }

  Future<void> _saveAll(List<PaperDoc> list) async {
    setState(() => savingAll = true);
    for (final d in list) {
      if (!mounted) break;
      if (PaperStore.instance.isSaved(d)) continue;
      try {
        setState(() {});
        await PaperStore.instance.fetch(d);
      } catch (_) {
        break;
      }
    }
    if (mounted) setState(() => savingAll = false);
  }

  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    final all = docs ?? [];
    final pyq = all.where((d) => d.kind == 'pyq').toList();
    final subjects = [for (final s in ContentRepo.instance.subjects) if (pyq.any((d) => d.subject == s.id)) s];
    final years = pyq.map((d) => d.year!).toSet();
    final shown = tab == 'pyq' ? pyq.where((d) => d.subject == subject).toList() : all.where((d) => d.kind == tab).toList();

    return ListView(padding: const EdgeInsets.fromLTRB(20, 20, 20, 60), children: [
      Constrained(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('Board papers', style: DasuText.h1(pal.ink)),
                const SizedBox(height: 4),
                Text(
                  pyq.isEmpty
                      ? 'CISCE specimen papers, syllabuses and guides.'
                      : '${pyq.length} ICSE board papers from ${years.isEmpty ? '' : '${years.reduce((a, b) => a < b ? a : b)} to ${years.reduce((a, b) => a > b ? a : b)}'}, plus the 2027 specimens. Papers you open stay saved for offline use.',
                  style: DasuText.body2(pal.soft),
                ),
              ]),
            ),
            const Mascot(pose: 'read', size: 92),
          ]),
          const SizedBox(height: 16),
          // Fades at the right edge so the row reads as scrollable rather than clipped.
          ShaderMask(
            shaderCallback: (r) => const LinearGradient(colors: [Colors.white, Colors.white, Colors.transparent], stops: [0, .9, 1]).createShader(r),
            blendMode: BlendMode.dstIn,
            child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.only(right: 28),
            child: Row(children: [
              for (final t in const [('model', 'Model papers'), ('pyq', 'Past papers'), ('specimen', "Specimen '27"), ('syllabus', 'Syllabus'), ('guide', 'Guides')])
                Padding(
                  padding: const EdgeInsets.only(right: 8),
                  child: _Tab(label: t.$2, on: tab == t.$1, onTap: () => setState(() => tab = t.$1)),
                ),
            ]),
          )),
          const SizedBox(height: 14),
          if (tab == 'model')
            _models(pal)
          else if (docs == null)
            const Padding(padding: EdgeInsets.all(40), child: Center(child: CircularProgressIndicator()))
          else if (tab == 'pyq') ...[
            SizedBox(
              height: 92,
              child: ListView(scrollDirection: Axis.horizontal, children: [
                for (final s in subjects)
                  Padding(
                    padding: const EdgeInsets.only(right: 10),
                    child: _SubjectChip(meta: s, on: subject == s.id, count: pyq.where((d) => d.subject == s.id).length, onTap: () => setState(() => subject = s.id)),
                  ),
              ]),
            ),
            const SizedBox(height: 12),
            _SaveAllBar(list: shown, busy: savingAll, onSave: () => _saveAll(shown)),
            const SizedBox(height: 12),
            LayoutBuilder(builder: (context, c) {
              final cols = c.maxWidth > 560 ? 3 : 2;
              const gap = 12.0;
              final w = (c.maxWidth - gap * (cols - 1)) / cols;
              return Wrap(spacing: gap, runSpacing: gap, children: [
                for (final d in shown) SizedBox(width: w, child: _YearCard(doc: d, onTap: () => _open(d))),
              ]);
            }),
            const SizedBox(height: 16),
            Text(
              'Board papers are © CISCE. Copies come from public archives (icseboard.org and examrace.com), so some pages carry their watermark. 2021 had no board exam; 2022 was a two-semester year.',
              style: DasuText.small(pal.soft),
            ),
          ] else if (shown.isEmpty)
            Padding(padding: const EdgeInsets.all(30), child: Text('Nothing here yet.', style: DasuText.body2(pal.soft), textAlign: TextAlign.center))
          else
            for (final d in shown) Padding(padding: const EdgeInsets.only(bottom: 10), child: _DocRow(doc: d, onTap: () => _open(d))),
        ]),
      ),
    ]);
  }
}

extension on _PapersScreenState {
  /// Model question papers: a fresh full ICSE-pattern paper every time, auto-marked out of 80.
  Widget _models(Dasu pal) {
    final p = Progress.instance;
    final repo = ContentRepo.instance;
    final mine = [for (final s in repo.subjects) if (p.subjects.isEmpty || p.subjects.contains(s.id)) s];
    final rest = [for (final s in repo.subjects) if (!mine.contains(s)) s];
    Widget card(SubjectMeta s) {
      final scores = p.mockScores[s.id] ?? const <int>[];
      final last = scores.isEmpty ? null : scores.last;
      final best = scores.isEmpty ? null : scores.reduce((a, b) => a > b ? a : b);
      return Padding(
        padding: const EdgeInsets.only(bottom: 10),
        child: TileCard(
          onTap: () async {
            Sfx.play('tap');
            final session = await modelPaper(p, s.id);
            if (!mounted) return;
            await LessonScreen.open(context, session);
            if (mounted) _refresh();
          },
          child: Row(children: [
            DIcon(s.icon, size: 44),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(s.name, style: DasuText.h3(pal.ink)),
                const SizedBox(height: 2),
                Text(last == null ? '80 marks · 60 min' : 'Last ${(last * 80 / 100).round()}/80 · best ${(best! * 80 / 100).round()}/80 · ${scores.length} taken', style: DasuText.small(pal.soft)),
                if (scores.length > 1) ...[
                  const SizedBox(height: 6),
                  SizedBox(
                    height: 18,
                    child: Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
                      for (final v in scores.length > 10 ? scores.sublist(scores.length - 10) : scores)
                        Container(width: 8, height: 4 + 14 * v / 100, margin: const EdgeInsets.only(right: 3), decoration: BoxDecoration(color: s.color, borderRadius: BorderRadius.circular(2))),
                    ]),
                  ),
                ],
              ]),
            ),
            Container(padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10), decoration: BoxDecoration(color: DasuColors.deep(s.color), borderRadius: BorderRadius.circular(12), boxShadow: [BoxShadow(color: DasuColors.darken(DasuColors.deep(s.color), .12), offset: const Offset(0, 3))]), child: Text(last == null ? 'START' : 'AGAIN', style: DasuText.button(Colors.white).copyWith(fontSize: 13))),
          ]),
        ),
      );
    }

    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(color: DasuColors.brand.withValues(alpha: pal.dark ? .16 : .07), borderRadius: BorderRadius.circular(16), border: Border.all(color: DasuColors.brand.withValues(alpha: .35), width: 2)),
        child: Row(children: [
          const Mascot(pose: 'determined', size: 70, animate: false),
          const SizedBox(width: 12),
          Expanded(child: Text('A new model paper every time, set like the board: Section A covers the whole syllabus, Section B goes deep into the chapters CISCE asks most. Timed, auto-marked out of 80.', style: DasuText.body2(pal.ink))),
        ]),
      ),
      const SizedBox(height: 14),
      for (final s in mine) card(s),
      if (rest.isNotEmpty) ...[
        const SectionTitle('Other subjects'),
        for (final s in rest) card(s),
      ],
    ]);
  }
}

class _SubjectChip extends StatelessWidget {
  final SubjectMeta meta;
  final bool on;
  final int count;
  final VoidCallback onTap;
  const _SubjectChip({required this.meta, required this.on, required this.count, required this.onTap});
  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    return SizedBox(
      width: 86,
      child: TileCard(
        onTap: onTap,
        padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 4),
        border: on ? meta.color : null,
        fill: on ? (pal.dark ? DasuColors.darken(meta.color, .32) : DasuColors.lighten(meta.color, .38)) : null,
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          DIcon(meta.icon, size: 34),
          const SizedBox(height: 4),
          Text(meta.short, maxLines: 1, overflow: TextOverflow.ellipsis, style: DasuText.small(on ? (pal.dark ? Colors.white : DasuColors.darken(meta.color, .22)) : pal.soft).copyWith(fontWeight: FontWeight.w900, fontSize: 12)),
        ]),
      ),
    );
  }
}

class _SaveAllBar extends StatelessWidget {
  final List<PaperDoc> list;
  final bool busy;
  final VoidCallback onSave;
  const _SaveAllBar({required this.list, required this.busy, required this.onSave});
  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    final saved = list.where(PaperStore.instance.isSaved).length;
    final left = list.where((d) => !PaperStore.instance.isSaved(d)).fold<int>(0, (n, d) => n + d.bytes);
    final done = saved == list.length && list.isNotEmpty;
    return Container(
      padding: const EdgeInsets.fromLTRB(14, 10, 10, 10),
      decoration: BoxDecoration(color: pal.raised, borderRadius: BorderRadius.circular(14), border: Border.all(color: pal.line, width: 2)),
      child: Row(children: [
        DIcon(done ? 'check' : 'node-paper', size: 26),
        const SizedBox(width: 10),
        Expanded(
          child: Text(done ? 'All ${list.length} papers saved offline' : '$saved of ${list.length} saved offline', style: DasuText.body2(pal.ink).copyWith(fontWeight: FontWeight.w800)),
        ),
        if (!done)
          busy
              ? const Padding(padding: EdgeInsets.all(8), child: SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 3)))
              : TextButton(onPressed: onSave, child: Text('SAVE ALL · ${_mb(left)}', style: DasuText.small(Dasu.of(context).accent).copyWith(fontWeight: FontWeight.w900))),
      ]),
    );
  }
}

class _YearCard extends StatelessWidget {
  final PaperDoc doc;
  final VoidCallback onTap;
  const _YearCard({required this.doc, required this.onTap});
  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    final meta = ContentRepo.instance.subject(doc.subject);
    final color = meta?.color ?? DasuColors.brand;
    final saved = PaperStore.instance.isSaved(doc);
    final opened = Progress.instance.papersOpened.contains(doc.id);
    final prog = PaperStore.instance.progress[doc.asset];
    return TileCard(
      onTap: prog == null ? onTap : null,
      padding: const EdgeInsets.fromLTRB(14, 12, 12, 12),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Container(width: 6, height: 26, decoration: BoxDecoration(color: color, borderRadius: BorderRadius.circular(3))),
          const SizedBox(width: 8),
          Text('${doc.year}', style: DasuText.h2(pal.ink)),
          const Spacer(),
          if (prog != null)
            ValueListenableBuilder<double>(
              valueListenable: prog,
              builder: (_, v, _) => SizedBox(width: 24, height: 24, child: CircularProgressIndicator(value: v == 0 ? null : v, strokeWidth: 3, color: color)),
            )
          else if (opened)
            const DIcon('check', size: 22)
          else if (saved)
            Glyph('ui-saved', size: 22, color: DasuColors.green)
          else
            Glyph('ui-download', size: 22, color: pal.mute),
        ]),
        const SizedBox(height: 4),
        Text(doc.note ?? 'Board paper', style: DasuText.small(pal.ink).copyWith(fontWeight: FontWeight.w900)),
        Text('${doc.pages} pages · ${_mb(doc.bytes)}', style: DasuText.small(pal.soft)),
      ]),
    );
  }
}

class _DocRow extends StatelessWidget {
  final PaperDoc doc;
  final VoidCallback onTap;
  const _DocRow({required this.doc, required this.onTap});
  @override
  Widget build(BuildContext context) {
    final pal = Dasu.of(context);
    final d = doc;
    final opened = Progress.instance.papersOpened.contains(d.id);
    return TileCard(
      onTap: onTap,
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
        if (opened) const DIcon('check', size: 24) else if (d.online) Glyph('ui-external', size: 22, color: pal.mute) else Glyph('ui-chevron', size: 30, color: pal.mute),
      ]),
    );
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
            color: on ? (pal.dark ? DasuColors.brandNight : DasuColors.brandLight) : pal.card,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: on ? DasuColors.brand : pal.line, width: 2),
          ),
          child: Text(label.toUpperCase(), style: DasuText.small(on ? DasuColors.brandText : pal.soft).copyWith(fontWeight: FontWeight.w900, letterSpacing: .6)),
        ),
      ),
    );
  }
}

/// Native PDF viewer (PDFium) with an optional exam timer.
class PaperViewer extends StatefulWidget {
  final PaperDoc doc;
  final File? file;
  const PaperViewer({super.key, required this.doc, this.file});

  static Future<void> open(BuildContext context, PaperDoc d) async {
    Progress.instance.papersOpened.add(d.id);
    Progress.instance.save();
    final f = d.downloadable ? await PaperStore.instance.file(d) : null;
    if (!context.mounted) return;
    await Navigator.of(context).push(MaterialPageRoute(builder: (_) => PaperViewer(doc: d, file: f)));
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
            content: const Text('Pens down. Check your answers, then ask Dasu to mark anything you are unsure about.'),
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
    final params = PdfViewerParams(
      backgroundColor: pal.raised,
      loadingBannerBuilder: (context, done, total) => const Center(child: CircularProgressIndicator()),
    );
    return Scaffold(
      backgroundColor: pal.raised,
      appBar: AppBar(
        backgroundColor: pal.bg,
        surfaceTintColor: Colors.transparent,
        title: Text(d.title, style: DasuText.h3(pal.ink), overflow: TextOverflow.ellipsis),
        actions: [
          if (d.kind == 'specimen' || d.kind == 'pyq')
            left == null
                ? TextButton.icon(onPressed: _startTimer, icon: const DIcon('target', size: 22), label: Text('EXAM MODE', style: DasuText.small(Dasu.of(context).accent).copyWith(fontWeight: FontWeight.w900)))
                : Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 8),
                    child: Center(child: Text(_fmt(left!), style: DasuText.stat(left! < 600 ? DasuColors.red : pal.ink))),
                  ),
          IconButton(
            tooltip: 'Ask Dasu about this paper',
            icon: const DIcon('oscar', size: 26),
            onPressed: () => AskScreen.openWith(context, 'I am working through the ${d.name} ${d.kind == 'pyq' ? 'board paper' : 'paper'}${d.year != null ? ' (ICSE ${d.year})' : ''}. ', about: 'The learner has the official CISCE document "${d.title}" open.'),
          ),
          const SizedBox(width: 6),
        ],
      ),
      body: widget.file != null ? PdfViewer.file(widget.file!.path, controller: ctl, params: params) : PdfViewer.asset(d.asset, controller: ctl, params: params),
    );
  }
}
