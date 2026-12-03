#!/usr/bin/env python3
"""Pre-render Mermaid (.mmd) diagrams under _build/_pages/ to sibling .svg files.

Uses headless Google Chrome / Chromium with the exact same Mermaid v12 theme
and arrowhead tinting as _build/_partials/script-mermaid.html, plus a
post-Mermaid metadata footer on the standalone SVG files.

Usage:
    python3 gds-local/_build/render_diagrams.py [--force]
"""

import argparse
from functools import partial
import html as html_lib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import threading

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PAGES_DIR = os.path.join(SCRIPT_DIR, "_pages")
HOMEPAGE_URL = "https://architecture.cddo.cabinetoffice.gov.uk/gds-local/"
FOOTER_BRAND = "GDS - Local Government Architecture Model"

AREA_LABELS = {
    "planning-and-development": "Planning and Development",
    "development-management": "Development Management",
    "building-control": "Building Control",
    "planning-policy": "Planning Policy",
}

HARNESS_HTML = r"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Mermaid Pre-renderer</title>
  <style>
    body {
      margin: 0;
      padding: 20px;
      background: #ffffff;
      font-family: "GDS Transport", Arial, sans-serif;
    }
    .ht-mmd-title {
      font-family: "GDS Transport", Arial, sans-serif !important;
      font-size: 14px !important;
      font-weight: 700 !important;
      color: #0b0c0c !important;
      line-height: 1.25 !important;
      display: inline-block;
      white-space: nowrap;
    }
    .ht-mmd-sub {
      font-family: "GDS Transport", Arial, sans-serif !important;
      font-size: 11.5px !important;
      font-weight: 400 !important;
      color: #505a5f !important;
      line-height: 1.25 !important;
      display: inline-block;
      white-space: nowrap;
      margin-top: 2px;
    }
    .ht-mmd-sub--warn { color: #d4351c !important; }
    .ht-mmd-edge {
      font-family: "GDS Transport", Arial, sans-serif !important;
      font-size: 11.5px !important;
      font-weight: 400 !important;
      line-height: 1.25 !important;
      color: #505a5f !important;
      background-color: #ffffff !important;
      display: inline-block;
      padding: 1px 4px;
      text-align: center;
      white-space: nowrap;
    }
    .ht-mmd-edge--red { color: #d4351c !important; font-weight: 600 !important; }
    .ht-mmd-edge--blue { color: #1d70b8 !important; font-weight: 600 !important; }
    .ht-mmd-edge--green { color: #00703c !important; font-weight: 600 !important; }
    .ht-mmd-edge--muted { color: #505a5f !important; }
    .node rect { rx: 3px; ry: 3px; }
    .edgeLabel, span.edgeLabel, span.edgeLabel p, span.nodeLabel p {
      margin: 0 !important;
      padding: 0 !important;
      background-color: transparent !important;
    }
    .labelBkg {
      background-color: #ffffff !important;
      padding: 0 !important;
    }
  </style>
</head>
<body>
  <div id="host"></div>
  <script src="https://cdn.jsdelivr.net/npm/mermaid@12/dist/mermaid.min.js"></script>
  <script>
    (async function () {
      const results = [];
      try {
        if (typeof mermaid === 'undefined') {
          throw new Error('mermaid failed to load from CDN');
        }
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'loose',
          look: 'classic',
          theme: 'base',
          themeVariables: {
            primaryColor: '#ffffff',
            primaryBorderColor: '#0b0c0c',
            primaryTextColor: '#0b0c0c',
            lineColor: '#0b0c0c',
            secondaryColor: '#f3f2f1',
            tertiaryColor: '#f3f2f1',
            edgeLabelBackground: '#ffffff',
            fontFamily: '"GDS Transport", Arial, sans-serif',
            fontSize: '14px'
          },
          flowchart: {
            htmlLabels: true,
            curve: 'stepBefore',
            wrappingWidth: 220,
            padding: 14,
            nodeSpacing: 32,
            rankSpacing: 56,
            useMaxWidth: true
          }
        });

        function tintMermaidArrowheads(svgEl) {
          if (!svgEl) return;
          const defs = svgEl.querySelector('defs');
          if (!defs) return;
          const defaultStroke = 'rgb(11, 12, 12)';
          svgEl.querySelectorAll('path[marker-end], path[marker-start]').forEach(function (path) {
            const stroke = window.getComputedStyle(path).stroke;
            if (!stroke || stroke === 'none' || stroke === defaultStroke) return;
            const colorKey = stroke.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '');
            ['marker-end', 'marker-start'].forEach(function (attr) {
              const val = path.getAttribute(attr);
              if (!val) return;
              const m = val.match(/url\((?:["'])?#([^"')]+)(?:["'])?\)/);
              if (!m) return;
              const baseId = m[1];
              const tintedId = baseId + '--' + colorKey;
              if (!svgEl.getElementById(tintedId)) {
                const origMarker = svgEl.getElementById(baseId);
                if (!origMarker) return;
                const clone = origMarker.cloneNode(true);
                clone.setAttribute('id', tintedId);
                clone.querySelectorAll('path, polygon, circle').forEach(function (shape) {
                  shape.style.fill = stroke;
                  shape.style.stroke = stroke;
                });
                defs.appendChild(clone);
              }
              path.setAttribute(attr, 'url(#' + tintedId + ')');
            });
          });
        }

        function formatMultilineTitle(svgEl) {
          if (!svgEl) return;
          const titleEl = svgEl.querySelector('.flowchartTitleText');
          if (!titleEl) return;
          const raw = titleEl.textContent || '';
          if (raw.indexOf('\n') === -1) return;
          const lines = raw.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
          if (lines.length < 2) return;

          const x = titleEl.getAttribute('x') || '0';
          const y = parseFloat(titleEl.getAttribute('y') || '0');
          const extraTop = (lines.length - 1) * 20 + 6;
          titleEl.setAttribute('y', String(y - (extraTop - 4)));

          const vb = svgEl.getAttribute('viewBox');
          if (vb) {
            const parts = vb.trim().split(/\s+/).map(Number);
            if (parts.length === 4 && parts.every(function (n) { return !isNaN(n); })) {
              parts[1] -= extraTop;
              parts[3] += extraTop;
              svgEl.setAttribute('viewBox', parts.join(' '));
            }
          }

          titleEl.textContent = '';
          lines.forEach(function (line, idx) {
            const tspan = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
            tspan.setAttribute('x', x);
            tspan.setAttribute('dy', idx === 0 ? '0' : '20');
            tspan.setAttribute('class', idx === 0 ? 'ht-svg-title-main' : 'ht-svg-title-sub');
            tspan.textContent = line;
            titleEl.appendChild(tspan);
          });
        }

        const resp = await fetch('/diagrams.json');
        const items = await resp.json();
        const host = document.getElementById('host');

        for (const item of items) {
          try {
            const rendered = await mermaid.render(item.id, item.source.trim());
            host.innerHTML = rendered.svg;
            const svgEl = host.querySelector('svg');
            if (svgEl) {
              tintMermaidArrowheads(svgEl);
              formatMultilineTitle(svgEl);
              const styleEl = svgEl.querySelector('style') || document.createElementNS('http://www.w3.org/2000/svg', 'style');
              if (!styleEl.parentNode) svgEl.insertBefore(styleEl, svgEl.firstChild);
              styleEl.textContent += '\n' +
                '.node rect{rx:3px;ry:3px;}\n' +
                '.edgeLabel,span.edgeLabel,span.edgeLabel p,span.nodeLabel p{margin:0!important;padding:0!important;background-color:transparent!important;}\n' +
                '.labelBkg{background-color:#ffffff!important;padding:0!important;}\n' +
                '.flowchartTitleText{font-family:"GDS Transport",Arial,sans-serif!important;font-size:15px!important;font-weight:700!important;fill:#0b0c0c!important;}\n' +
                '.ht-svg-title-main{font-size:16px!important;font-weight:700!important;fill:#0b0c0c!important;}\n' +
                '.ht-svg-title-sub{font-size:13px!important;font-weight:600!important;fill:#505a5f!important;}\n' +
                '.ht-svg-footer-area{font-family:"GDS Transport",Arial,sans-serif!important;font-size:12px!important;font-weight:700!important;fill:#0b0c0c!important;}\n' +
                '.ht-svg-footer-sub{font-family:"GDS Transport",Arial,sans-serif!important;font-size:11.5px!important;font-weight:400!important;fill:#505a5f!important;}\n' +
                '.ht-svg-footer-brand{font-family:"GDS Transport",Arial,sans-serif!important;font-size:12px!important;font-weight:700!important;fill:#1d70b8!important;text-decoration:underline;}\n' +
                '.ht-mmd-title{font-family:"GDS Transport",Arial,sans-serif!important;font-size:14px!important;font-weight:700!important;color:#0b0c0c!important;line-height:1.25!important;display:inline-block;white-space:nowrap;}\n' +
                '.ht-mmd-sub{font-family:"GDS Transport",Arial,sans-serif!important;font-size:11.5px!important;font-weight:400!important;color:#505a5f!important;line-height:1.25!important;display:inline-block;white-space:nowrap;margin-top:2px;}\n' +
                '.ht-mmd-sub--warn{color:#d4351c!important;}\n' +
                '.ht-mmd-edge{font-family:"GDS Transport",Arial,sans-serif!important;font-size:11.5px!important;font-weight:400!important;line-height:1.25!important;color:#505a5f!important;background-color:#ffffff!important;display:inline-block;padding:1px 4px;text-align:center;white-space:nowrap;}\n' +
                '.ht-mmd-edge--red{color:#d4351c!important;font-weight:600!important;}\n' +
                '.ht-mmd-edge--blue{color:#1d70b8!important;font-weight:600!important;}\n' +
                '.ht-mmd-edge--green{color:#00703c!important;font-weight:600!important;}\n' +
                '.ht-mmd-edge--muted{color:#505a5f!important;}\n';
              results.push({ path: item.path, svg: new XMLSerializer().serializeToString(svgEl) });
            } else {
              results.push({ path: item.path, error: 'No <svg> produced' });
            }
          } catch (err) {
            results.push({ path: item.path, error: String(err) });
          }
        }
      } catch (fatal) {
        results.push({ path: '__fatal__', error: String(fatal) });
      }
      await fetch('/done', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ results })
      });
    })();
  </script>
</body>
</html>
"""


def find_chrome():
    """Locate a Chrome or Chromium binary suitable for headless rendering."""
    candidates = [
        os.environ.get("CHROME_BIN"),
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Chromium.app/Contents/MacOS/Chromium",
        shutil.which("google-chrome"),
        shutil.which("chromium"),
        shutil.which("chromium-browser"),
    ]
    for c in candidates:
        if c and os.path.isfile(c) and os.access(c, os.X_OK):
            return c
    return None


def derive_area_labels(rel_path):
    """Derive (business_area, sub_area) display labels from a relative _pages path."""
    parts = rel_path.replace("\\", "/").split("/")
    area_slug = parts[1] if len(parts) > 2 and parts[0] == "business-area" else parts[0]
    sub_slug = parts[-2] if len(parts) >= 2 else ""
    business_area = AREA_LABELS.get(area_slug, area_slug.replace("-", " ").title())
    sub_area = AREA_LABELS.get(sub_slug, sub_slug.replace("-", " ").title())
    return business_area, sub_area


def find_stale_diagrams(force=False):
    """Return list of (rel_mmd_path, abs_mmd_path, abs_svg_path) needing render."""
    items = []
    for root_dir, _, files in os.walk(PAGES_DIR):
        for fname in sorted(files):
            if not fname.endswith(".mmd"):
                continue
            mmd_abs = os.path.join(root_dir, fname)
            svg_abs = mmd_abs[:-4] + ".svg"
            rel_path = os.path.relpath(mmd_abs, PAGES_DIR)
            if force or not os.path.exists(svg_abs) or os.path.getmtime(mmd_abs) > os.path.getmtime(svg_abs):
                items.append((rel_path, mmd_abs, svg_abs))
    items.sort(key=lambda t: t[0])
    return items


def _fmt_num(val):
    return str(round(val, 2)).rstrip("0").rstrip(".") or "0"


def normalise_svg(svg_text, business_area, sub_area):
    """Ensure standalone SVG has xmlns, explicit viewBox dimensions, white background, and footer."""
    m = re.match(r"^(<\?xml[^>]*\?>\s*)?<svg\b([^>]*)>", svg_text, re.DOTALL)
    if not m:
        return svg_text
    attrs = m.group(2)

    if "xmlns=" not in attrs:
        attrs += ' xmlns="http://www.w3.org/2000/svg"'
    if "xmlns:xlink=" not in attrs:
        attrs += ' xmlns:xlink="http://www.w3.org/1999/xlink"'

    footer_markup = ""
    vb_match = re.search(r'viewBox="([^"]+)"', attrs)
    if vb_match:
        parts = vb_match.group(1).strip().split()
        if len(parts) == 4:
            try:
                min_x, min_y, vb_w, vb_h = (float(x) for x in parts)
                if vb_w < 560:
                    pad = (560.0 - vb_w) / 2.0
                    min_x -= pad
                    vb_w = 560.0

                orig_vb_h = vb_h
                footer_h = 54.0
                vb_h += footer_h

                new_vb = f"{_fmt_num(min_x)} {_fmt_num(min_y)} {_fmt_num(vb_w)} {_fmt_num(vb_h)}"
                attrs = re.sub(r'viewBox="[^"]*"', f'viewBox="{new_vb}"', attrs)

                w_str = _fmt_num(vb_w)
                h_str = _fmt_num(vb_h)
                if re.search(r'\bwidth="[^"]*"', attrs):
                    attrs = re.sub(r'\bwidth="[^"]*"', f'width="{w_str}"', attrs)
                else:
                    attrs += f' width="{w_str}"'
                if re.search(r'\bheight="[^"]*"', attrs):
                    attrs = re.sub(r'\bheight="[^"]*"', f'height="{h_str}"', attrs)
                else:
                    attrs += f' height="{h_str}"'

                divider_y = min_y + orig_vb_h + 14.0
                left_x = min_x + 12.0
                right_x = min_x + vb_w - 12.0
                area_esc = html_lib.escape(business_area)
                sub_esc = html_lib.escape(sub_area)
                brand_esc = html_lib.escape(FOOTER_BRAND)
                url_esc = html_lib.escape(HOMEPAGE_URL, quote=True)

                footer_markup = (
                    f'<g class="ht-svg-footer">'
                    f'<line x1="{_fmt_num(left_x)}" y1="{_fmt_num(divider_y)}" '
                    f'x2="{_fmt_num(right_x)}" y2="{_fmt_num(divider_y)}" '
                    f'stroke="#b1b4b6" stroke-width="1"/>'
                    f'<text x="{_fmt_num(left_x)}" y="{_fmt_num(divider_y + 18)}" '
                    f'text-anchor="start" class="ht-svg-footer-area">{area_esc}</text>'
                    f'<text x="{_fmt_num(left_x)}" y="{_fmt_num(divider_y + 34)}" '
                    f'text-anchor="start" class="ht-svg-footer-sub">{sub_esc}</text>'
                    f'<a href="{url_esc}" xlink:href="{url_esc}" target="_blank" rel="noopener">'
                    f'<text x="{_fmt_num(right_x)}" y="{_fmt_num(divider_y + 26)}" '
                    f'text-anchor="end" class="ht-svg-footer-brand">{brand_esc}</text>'
                    f'</a>'
                    f'</g>'
                )
            except ValueError:
                pass

    style_val = "background-color:#ffffff;max-width:100%;height:auto;"
    if re.search(r'\bstyle="[^"]*"', attrs):
        attrs = re.sub(r'\bstyle="[^"]*"', f'style="{style_val}"', attrs)
    else:
        attrs += f' style="{style_val}"'

    rest = svg_text[m.end():]
    if footer_markup and rest.endswith("</svg>"):
        rest = rest[:-6] + footer_markup + "</svg>"
    return f"<svg{attrs}>{rest}"


class _HarnessHandler(BaseHTTPRequestHandler):
    def __init__(self, diagrams_payload, on_results, *args, **kwargs):
        self.diagrams_payload = diagrams_payload
        self.on_results = on_results
        super().__init__(*args, **kwargs)

    def log_message(self, format, *args):
        pass

    def do_GET(self):
        if self.path == "/":
            body = HARNESS_HTML.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        elif self.path == "/diagrams.json":
            body = json.dumps(self.diagrams_payload).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        else:
            self.send_response(404)
            self.end_headers()

    def do_POST(self):
        if self.path != "/done":
            self.send_response(404)
            self.end_headers()
            return
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length)
        data = json.loads(raw.decode("utf-8"))
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(b'{"ok":true}')
        self.on_results(data.get("results", []))


def main():
    parser = argparse.ArgumentParser(description="Pre-render .mmd diagrams to .svg using headless Chrome.")
    parser.add_argument("--force", action="store_true", help="Re-render all .mmd files even if .svg is up to date.")
    args = parser.parse_args()

    stale = find_stale_diagrams(force=args.force)
    if not stale:
        print("All Mermaid .svg diagrams are up to date.")
        return 0

    chrome = find_chrome()
    if not chrome:
        print("Error: Could not find Google Chrome / Chromium binary (set CHROME_BIN to override).", file=sys.stderr)
        return 1

    payload = []
    target_map = {}
    for idx, (rel_path, mmd_abs, svg_abs) in enumerate(stale):
        with open(mmd_abs, "r", encoding="utf-8") as f:
            src = f.read()
        diag_id = f"ht-pre-{idx}"
        payload.append({"path": rel_path, "id": diag_id, "source": src})
        target_map[rel_path] = svg_abs

    done_event = threading.Event()
    collected = []

    def handle_results(results):
        collected.extend(results)
        done_event.set()

    handler = partial(_HarnessHandler, payload, handle_results)
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    server_thread = threading.Thread(target=server.serve_forever, daemon=True)
    server_thread.start()

    user_data_dir = tempfile.mkdtemp(prefix="lgam-mmd-chrome-")
    proc = None
    try:
        cmd = [
            chrome,
            "--headless=new",
            "--disable-gpu",
            "--no-first-run",
            "--no-default-browser-check",
            f"--user-data-dir={user_data_dir}",
            "--virtual-time-budget=30000",
            f"http://127.0.0.1:{port}/",
        ]
        proc = subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        if not done_event.wait(timeout=60):
            print("Error: Timed out waiting for headless Chrome to render diagrams.", file=sys.stderr)
            return 1
    finally:
        if proc and proc.poll() is None:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()
        server.shutdown()
        server.server_close()
        shutil.rmtree(user_data_dir, ignore_errors=True)

    errors = []
    written = 0
    for item in collected:
        rel_path = item.get("path")
        if item.get("error"):
            errors.append(f"{rel_path}: {item['error']}")
            continue
        svg_abs = target_map.get(rel_path)
        if not svg_abs:
            continue
        business_area, sub_area = derive_area_labels(rel_path)
        svg_out = normalise_svg(item["svg"], business_area, sub_area)
        with open(svg_abs, "w", encoding="utf-8") as f:
            f.write(svg_out)
        written += 1
        print(f"  [svg] {rel_path[:-4]}.svg ({len(svg_out) / 1024:.1f} KB)")

    if errors:
        for err in errors:
            print(f"  [error] {err}", file=sys.stderr)
        return 1

    print(f"Rendered {written} SVG diagram(s).")
    return 0


if __name__ == "__main__":
    sys.exit(main())
