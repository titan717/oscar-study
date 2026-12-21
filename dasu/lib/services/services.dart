import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:http/http.dart' as http;
import 'package:package_info_plus/package_info_plus.dart';
import 'package:path_provider/path_provider.dart';
import 'package:url_launcher/url_launcher.dart';

import '../data/content.dart';
import '../data/progress.dart';

const apiBase = 'https://oscar-study.vercel.app';
const repoSlug = 'titan717/oscar-study';
const contentBase = 'https://raw.githubusercontent.com/$repoSlug/main/app/assets/content';

// ---------------------------------------------------------------- Sound
class Sfx {
  static final _players = <String, AudioPlayer>{};
  static bool _broken = false;

  static Future<void> play(String name) async {
    if (!Progress.instance.sound || _broken) return;
    if (Platform.isLinux) return _playLinux(name);
    try {
      final p = _players.putIfAbsent(name, () => AudioPlayer()..setReleaseMode(ReleaseMode.stop));
      await p.stop();
      await p.play(AssetSource('sfx/$name.wav'), volume: name == 'tap' ? .5 : .85);
    } catch (e) {
      _broken = true; // no audio backend (for example a headless Linux box)
      debugPrint('sound off: $e');
    }
  }

  // audioplayers' GStreamer backend aborts the whole process when plugins are
  // missing, so on Linux the clips are played by the desktop's own player.
  static final _files = <String, String>{};
  static String? _linuxPlayer;
  static Future<void> _playLinux(String name) async {
    try {
      var path = _files[name];
      if (path == null) {
        final data = await rootBundle.load('assets/sfx/$name.wav');
        final dir = await getTemporaryDirectory();
        final f = File('${dir.path}/dasu-sfx-$name.wav');
        await f.writeAsBytes(data.buffer.asUint8List());
        path = _files[name] = f.path;
      }
      if (_linuxPlayer == null) {
        for (final c in const ['pw-play', 'paplay', 'aplay']) {
          final r = await Process.run('which', [c]);
          if (r.exitCode == 0) {
            _linuxPlayer = c;
            break;
          }
        }
        if (_linuxPlayer == null) {
          _broken = true;
          return;
        }
      }
      await Process.start(_linuxPlayer!, [if (_linuxPlayer == 'aplay') '-q', path], mode: ProcessStartMode.detached);
    } catch (e) {
      _broken = true;
    }
  }

  static void haptic([bool heavy = false]) {
    if (!Progress.instance.haptics) return;
    heavy ? HapticFeedback.mediumImpact() : HapticFeedback.selectionClick();
  }
}

// ---------------------------------------------------------------- Oscar
class OscarEvent {
  final String type;
  final String text;
  final List<Map<String, dynamic>> items;
  OscarEvent(this.type, {this.text = '', this.items = const []});
}

/// Streams an answer from Oscar via the oscar-study API (server-sent events).
class Oscar {
  static Stream<OscarEvent> ask(String query, {List<Map<String, String>> history = const [], String? context, String? profile, List<String> memory = const [], List<Map<String, String>> files = const []}) async* {
    final client = http.Client();
    try {
      final req = http.Request('POST', Uri.parse('$apiBase/api/ask'));
      req.headers['content-type'] = 'application/json';
      req.body = jsonEncode({
        'query': query,
        'level': '10',
        'persona': 'dasu',
        if (context != null) 'context': context,
        if (profile != null) 'profile': profile,
        if (memory.isNotEmpty) 'memory': memory,
        'history': history,
        'files': files,
      });
      final res = await client.send(req).timeout(const Duration(seconds: 40));
      if (res.statusCode != 200) {
        final body = await res.stream.bytesToString();
        String msg = 'Oscar could not answer right now (${res.statusCode}).';
        try {
          msg = jsonDecode(body)['error'] ?? msg;
        } catch (_) {}
        yield OscarEvent('error', text: msg);
        return;
      }
      var buf = '';
      await for (final chunk in res.stream.transform(utf8.decoder)) {
        buf += chunk;
        while (true) {
          final i = buf.indexOf('\n\n');
          if (i < 0) break;
          final block = buf.substring(0, i);
          buf = buf.substring(i + 2);
          for (final line in block.split('\n')) {
            if (!line.startsWith('data:')) continue;
            final data = line.substring(5).trim();
            if (data.isEmpty || data == '[DONE]') continue;
            try {
              final j = jsonDecode(data) as Map<String, dynamic>;
              final t = j['type'] as String? ?? '';
              switch (t) {
                case 'token':
                  yield OscarEvent('token', text: j['text'] ?? '');
                case 'step':
                  yield OscarEvent('step', text: j['text'] ?? j['label'] ?? j['title'] ?? '');
                case 'sources':
                  yield OscarEvent('sources', items: ((j['items'] ?? j['sources'] ?? []) as List).map((e) => Map<String, dynamic>.from(e as Map)).toList());
                case 'done':
                  yield OscarEvent('done');
                case 'error':
                  yield OscarEvent('error', text: j['message'] ?? j['error'] ?? 'Something went wrong.');
              }
            } catch (_) {}
          }
        }
      }
      yield OscarEvent('done');
    } on TimeoutException {
      yield OscarEvent('error', text: 'Oscar is taking too long. Check your internet and try again.');
    } catch (e) {
      yield OscarEvent('error', text: 'You seem to be offline. Lessons still work without internet; Oscar needs a connection.');
    } finally {
      client.close();
    }
  }
}

// ---------------------------------------------------------------- Updates
class ReleaseInfo {
  final String version;
  final String notes;
  final String pageUrl;
  final String? assetUrl;
  final String? assetName;
  final int? size;
  ReleaseInfo(this.version, this.notes, this.pageUrl, this.assetUrl, this.assetName, this.size);
}

int _cmpVersion(String a, String b) {
  List<int> p(String s) => s.replaceAll(RegExp(r'^v'), '').split(RegExp(r'[.+-]')).map((e) => int.tryParse(e) ?? 0).toList();
  final x = p(a), y = p(b);
  for (var i = 0; i < 3; i++) {
    final d = (i < x.length ? x[i] : 0) - (i < y.length ? y[i] : 0);
    if (d != 0) return d;
  }
  return 0;
}

class Updater extends ChangeNotifier {
  Updater._();
  static final Updater instance = Updater._();

  String current = '1.0.0';
  ReleaseInfo? available;
  double? progress;
  String? status;
  int contentVersion = 0;
  bool contentUpdated = false;

  Future<void> init() async {
    try {
      current = (await PackageInfo.fromPlatform()).version;
    } catch (_) {}
  }

  String get _platformAsset {
    if (Platform.isAndroid) return '-android.apk'; // universal build, installs on every device
    if (Platform.isWindows) return '-windows-setup.exe';
    if (Platform.isMacOS) return '.dmg';
    if (Platform.isLinux) return '.AppImage';
    return '';
  }

  Future<void> check({bool silent = true}) async {
    try {
      status = silent ? null : 'Checking for updates…';
      notifyListeners();
      final r = await http.get(Uri.parse('https://api.github.com/repos/$repoSlug/releases/latest'), headers: {'accept': 'application/vnd.github+json'}).timeout(const Duration(seconds: 15));
      if (r.statusCode != 200) throw 'HTTP ${r.statusCode}';
      final j = jsonDecode(r.body) as Map<String, dynamic>;
      final tag = (j['tag_name'] ?? '') as String;
      if (_cmpVersion(tag, current) > 0) {
        Map<String, dynamic>? asset;
        for (final a in (j['assets'] as List? ?? [])) {
          final n = (a['name'] ?? '') as String;
          if (n.endsWith(_platformAsset) && _platformAsset.isNotEmpty) asset ??= Map<String, dynamic>.from(a);
          // 64-bit Android phones get the smaller arm64 build.
          if (Platform.isAndroid && Platform.version.contains('arm64') && n.endsWith('-android-arm64.apk')) asset = Map<String, dynamic>.from(a);
        }
        available = ReleaseInfo(tag.replaceAll('v', ''), (j['body'] ?? '') as String, j['html_url'] ?? 'https://github.com/$repoSlug/releases', asset?['browser_download_url'], asset?['name'], asset?['size']);
        status = null;
      } else {
        available = null;
        status = silent ? null : 'Dasu is up to date (v$current).';
      }
    } catch (e) {
      status = silent ? null : 'Could not check for updates. Are you online?';
    }
    notifyListeners();
    await checkContent();
  }

  /// Downloads newer lesson packs published to the repo (no app reinstall needed).
  Future<void> checkContent() async {
    final repo = ContentRepo.instance;
    final dir = repo.otaDir;
    if (dir == null) return;
    try {
      final r = await http.get(Uri.parse('$contentBase/catalog.json')).timeout(const Duration(seconds: 15));
      if (r.statusCode != 200) return;
      final j = jsonDecode(r.body) as Map<String, dynamic>;
      final v = (j['version'] ?? 0) as int;
      contentVersion = v;
      if (v == repo.version) return;
      await dir.create(recursive: true);
      final files = <String, String>{};
      for (final s in (j['subjects'] as List)) {
        final id = s['id'] as String;
        final f = await http.get(Uri.parse('$contentBase/$id.json')).timeout(const Duration(seconds: 30));
        if (f.statusCode != 200) return;
        jsonDecode(f.body); // validate
        files['$id.json'] = f.body;
      }
      for (final e in files.entries) {
        await File('${dir.path}/${e.key}').writeAsString(e.value);
      }
      await File('${dir.path}/catalog.json').writeAsString(r.body);
      repo.clearCache();
      await repo.init();
      contentUpdated = true;
      notifyListeners();
    } catch (e) {
      debugPrint('content update skipped: $e');
    }
  }

  /// File for a downloaded update, kept across launches so it is fetched once.
  File? ready;
  bool downloading = false;
  Timer? _timer;

  /// Checks now and every 6 hours while the app is open. When a newer version
  /// exists it is downloaded quietly in the background.
  void startAuto() {
    _timer?.cancel();
    check().then((_) => downloadInBackground());
    _timer = Timer.periodic(const Duration(hours: 6), (_) => check().then((_) => downloadInBackground()));
  }

  Future<Directory> _updatesDir() async {
    final d = Directory('${(await getApplicationSupportDirectory()).path}/updates');
    await d.create(recursive: true);
    return d;
  }

  /// Downloads the installer for this platform without asking. Resumes a
  /// partial file and verifies its size before marking it ready.
  Future<void> downloadInBackground() async {
    final a = available;
    if (a == null || a.assetUrl == null || a.assetName == null || downloading || ready != null) return;
    downloading = true;
    try {
      final dir = await _updatesDir();
      // Remove installers of older versions.
      for (final f in dir.listSync().whereType<File>()) {
        if (!f.path.endsWith(a.assetName!) && !f.path.endsWith('${a.assetName!}.part')) {
          try {
            f.deleteSync();
          } catch (_) {}
        }
      }
      final file = File('${dir.path}/${a.assetName}');
      if (file.existsSync() && (a.size == null || file.lengthSync() == a.size)) {
        ready = file;
        notifyListeners();
        return;
      }
      final part = File('${file.path}.part');
      var have = part.existsSync() ? part.lengthSync() : 0;
      final client = http.Client();
      final req = http.Request('GET', Uri.parse(a.assetUrl!));
      if (have > 0) req.headers['range'] = 'bytes=$have-';
      final res = await client.send(req).timeout(const Duration(seconds: 30));
      if (res.statusCode != 206) have = 0; // server ignored the range: start over
      final total = a.size ?? ((res.contentLength ?? 0) + have);
      final sink = part.openWrite(mode: have > 0 ? FileMode.append : FileMode.write);
      var got = have;
      var last = 0.0;
      await for (final c in res.stream) {
        sink.add(c);
        got += c.length;
        if (total > 0) {
          progress = got / total;
          if (progress! - last > .02) {
            last = progress!;
            notifyListeners();
          }
        }
      }
      await sink.close();
      client.close();
      if (a.size != null && part.lengthSync() != a.size) throw 'size mismatch';
      await part.rename(file.path);
      ready = file;
      progress = null;
      status = null;
    } catch (e) {
      debugPrint('background update paused: $e');
      progress = null;
    } finally {
      downloading = false;
      notifyListeners();
    }
  }

  Future<void> install() async {
    final a = available;
    if (a == null) return;
    if (a.assetUrl == null) {
      await launchUrl(Uri.parse(a.pageUrl), mode: LaunchMode.externalApplication);
      return;
    }
    try {
      if (ready == null) {
        status = 'Downloading v${a.version}…';
        notifyListeners();
        await downloadInBackground();
      }
      final file = ready;
      if (file == null) throw 'download failed';
      status = 'Installing…';
      notifyListeners();
      if (Platform.isAndroid) {
        await const MethodChannel('app.dasu/update').invokeMethod('installApk', {'path': file.path});
      } else if (Platform.isWindows) {
        await Process.start(file.path, ['/SILENT', '/RESTARTAPPLICATIONS'], mode: ProcessStartMode.detached);
        exit(0);
      } else if (Platform.isMacOS) {
        await Process.run('open', [file.path]);
      } else if (Platform.isLinux) {
        await Process.run('chmod', ['+x', file.path]);
        final self = Platform.environment['APPIMAGE'];
        if (self != null) {
          await file.copy('$self.new');
          await Process.run('chmod', ['+x', '$self.new']);
          await File('$self.new').rename(self);
          await Process.start(self, [], mode: ProcessStartMode.detached);
        } else {
          await Process.start(file.path, [], mode: ProcessStartMode.detached);
        }
        exit(0);
      }
      status = null;
      notifyListeners();
    } catch (e) {
      status = 'Update failed. Opening the download page instead.';
      progress = null;
      notifyListeners();
      await launchUrl(Uri.parse(a.pageUrl), mode: LaunchMode.externalApplication);
    }
  }
}
