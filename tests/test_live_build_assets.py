"""Delivery checks use fixture bytes; these tests never contact production."""
import hashlib
import importlib.util
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location(
    "live_build_assets", Path(__file__).parents[1] / "scripts" / "verify-live-build-assets.py"
)
verifier = importlib.util.module_from_spec(spec)
spec.loader.exec_module(verifier)


class LiveBuildAssetTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name) / "dist"
        self.payloads = {
            "assets/index.js": "console.log('Καλημέρα');".encode("utf-8"),
            "assets/theme.css": b"body{color:#123456}",
            "assets/nested/data.bin": b"\x00\xff\x80binary",
        }
        for name, data in self.payloads.items():
            path = self.root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(data)
        self.base = "https://example.test/rebuild/"

    def read(self, url):
        self.assertTrue(url.startswith(self.base))
        return self.payloads[url[len(self.base):]]

    def test_exact_unicode_and_binary_bytes_and_nested_assets(self):
        report = verifier.verify_assets(self.root, self.base, self.read)
        self.assertEqual(report["assetCount"], 3)
        for asset in report["assets"]:
            data = self.payloads[asset["path"]]
            self.assertEqual(asset["bytes"], len(data))
            self.assertEqual(asset["sha256"], hashlib.sha256(data).hexdigest())

    def test_changed_or_truncated_response_cannot_pass(self):
        def changed(url):
            data = self.read(url)
            return data[:-1] if url.endswith("index.js") else data
        with self.assertRaisesRegex(ValueError, "assets/index.js"):
            verifier.verify_assets(self.root, self.base, changed)

    def test_failed_download_is_not_a_successful_empty_asset(self):
        def denied(url):
            raise subprocess.CalledProcessError(22, ["curl", url])
        with self.assertRaises(subprocess.CalledProcessError):
            verifier.verify_assets(self.root, self.base, denied)

    def test_empty_or_incomplete_build_is_refused_before_network(self):
        shutil.rmtree(self.root / "assets")
        (self.root / "assets").mkdir()
        with patch.object(verifier, "fetch_bytes") as fetch:
            with self.assertRaisesRegex(ValueError, "JavaScript and CSS"):
                verifier.verify_assets(self.root, self.base)
            fetch.assert_not_called()
        (self.root / "assets" / "only.js").write_bytes(b"one")
        with self.assertRaisesRegex(ValueError, "JavaScript and CSS"):
            verifier.verify_assets(self.root, self.base, self.read)

    def test_symlink_cannot_read_or_publish_outside_build(self):
        outside = Path(self.temp.name) / "outside.txt"
        outside.write_text("fixture outside the build", encoding="utf-8")
        (self.root / "assets" / "link.js").symlink_to(outside)
        with patch.object(verifier, "fetch_bytes") as fetch:
            with self.assertRaisesRegex(ValueError, "symlinks"):
                verifier.verify_assets(self.root, self.base)
            fetch.assert_not_called()

    def test_http_credentials_queries_and_fragments_are_refused(self):
        for url in [
            "http://example.test/rebuild/", "ftp://example.test/rebuild/",
            "https://user@example.test/rebuild/", "https://example.test/?x=1",
            "https://example.test/#fragment",
        ]:
            with self.subTest(url=url), self.assertRaises(ValueError):
                verifier.verify_assets(self.root, url, self.read)

    def test_curl_keeps_tls_and_redirect_protocol_checks(self):
        completed = subprocess.CompletedProcess([], 0, stdout=b"raw bytes", stderr=b"")
        with patch.object(verifier.subprocess, "run", return_value=completed) as run:
            self.assertEqual(verifier.fetch_bytes(self.base + "assets/index.js"), b"raw bytes")
        command = run.call_args.args[0]
        self.assertNotIn("--insecure", command)
        self.assertEqual(command[command.index("--proto") + 1], "=https")
        self.assertEqual(command[command.index("--proto-redir") + 1], "=https")
        self.assertTrue(run.call_args.kwargs["check"])
        self.assertFalse(run.call_args.kwargs.get("shell", False))


if __name__ == "__main__":
    unittest.main()
