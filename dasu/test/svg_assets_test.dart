import 'dart:io';
import 'package:flutter_svg/flutter_svg.dart';
import 'package:flutter_test/flutter_test.dart';

/// Every SVG the app ships must parse with flutter_svg (stricter than browsers).
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test('all bundled SVGs parse', () async {
    final bad = <String>[];
    final files = Directory('assets').listSync(recursive: true).whereType<File>().where((f) => f.path.endsWith('.svg'));
    for (final f in files) {
      try {
        await vg.loadPicture(SvgStringLoader(f.readAsStringSync()), null);
      } catch (e) {
        bad.add('${f.path}: $e');
      }
    }
    expect(bad, isEmpty, reason: bad.join('\n'));
  });
}
