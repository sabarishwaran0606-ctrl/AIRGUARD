# Regenerates firmware/AirGuard_RX/dashboard.h from dashboard/index.html
# Run:  python3 tools_embed_dashboard.py   (after editing the dashboard)
import pathlib
root = pathlib.Path(__file__).parent
html = (root / "dashboard" / "index.html").read_text(encoding="utf-8")
assert ")rawliteral" not in html
out = ("// AUTO-GENERATED from dashboard/index.html by tools_embed_dashboard.py - do not edit by hand\n"
       "#pragma once\n#include <pgmspace.h>\n"
       "const char DASHBOARD_HTML[] PROGMEM = R\"rawliteral(" + html + ")rawliteral\";\n")
(root / "firmware" / "AirGuard_RX" / "dashboard.h").write_text(out, encoding="utf-8")
print("dashboard.h written,", len(html), "bytes of HTML")
