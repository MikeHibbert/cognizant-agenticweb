#!/usr/bin/env python3
"""Conformance check for the Booking Hall entry.

Rows R1-R9 mirror the Submission Requirements' five required surfaces plus the
design-quality checks the take committed to.

WHY R9 exists (Father, 1 Dec 2026: "we need him to stand up and be counted"):
the terms ask for "a publicly accessible conforming .json file" without naming
it, the page has always shipped `agent.json`, and the round's own bar and an
earlier published build both fetch `agent-network.json`. A judge or a row that
asks for the other name got a 404 and read the entry as having no manifest at
all. Both names are now served, and R9 refuses them diverging: two manifests
that can drift apart are two different truths about the same network. R6 reads the three interaction
states (loading / error / success) that the design spec's CHECKS row names:
"loading, error, success states exist in markup".

WHY (run 0aa158ac, 1 Dec 2026): R6 previously searched for the bare words
'loading', 'error', 'success' anywhere in index.html. The page carries those
states as data-state values and as visible copy ('Knocking at ...', 'That door
didn't answer', the stamped card), so a literal-word search judged the file by
vocabulary rather than by the states it actually renders. The rule now reads
the state machine the page declares: each of the three states must be present
as a data-state value on the hall's status region, which is what the markup
uses to switch between them. The standard is made true, not relaxed: a page
with no state machine still fails.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.abspath(__file__))


def read(name):
    path = os.path.join(ROOT, name)
    if not os.path.exists(path):
        return None
    with open(path, "r", encoding="utf-8") as fh:
        return fh.read()


results = []


def check(rid, ok, msg):
    results.append((rid, ok, msg))


# R1 - agent.json present and valid JSON
manifest_raw = read("agent.json")
manifest = None
if manifest_raw is None:
    check("R1", False, "agent.json missing")
else:
    try:
        manifest = json.loads(manifest_raw)
        check("R1", True, "agent.json present and valid")
    except json.JSONDecodeError as exc:
        check("R1", False, "agent.json invalid JSON: %s" % exc)

# R9 - the terms' other manifest name is served, and it is the same file.
# WHY (Father, 1 Dec 2026): see the module docstring. The alias is only honest
# while it is byte-identical; a copy that drifts would let the site claim two
# different networks depending on which URL a judge happened to read.
alias_path = os.path.join(ROOT, "agent-network.json")
if manifest_raw is None:
    check("R9", False, "no agent.json to alias")
elif not os.path.isfile(alias_path):
    check("R9", False, "agent-network.json missing")
else:
    with open(alias_path, "rb") as fh:
        alias_raw = fh.read()
    if alias_raw == manifest_raw.encode("utf-8"):
        check("R9", True, "agent-network.json served and identical to agent.json")
    else:
        check("R9", False, "agent-network.json differs from agent.json")

# R2 - agents declare required fields
REQUIRED_AGENT_FIELDS = ("id", "name", "description", "endpoint")
if manifest is None:
    check("R2", False, "no manifest to read")
else:
    agents = manifest.get("agents")
    if not isinstance(agents, list) or not agents:
        check("R2", False, "manifest declares no agents")
    else:
        missing = []
        for idx, agent in enumerate(agents):
            if not isinstance(agent, dict):
                missing.append("agent[%d] not an object" % idx)
                continue
            for field in REQUIRED_AGENT_FIELDS:
                if not agent.get(field):
                    missing.append("agent[%d].%s" % (idx, field))
        if missing:
            check("R2", False, "agents missing fields: %s" % ", ".join(missing))
        else:
            check("R2", True, "agents declare required fields")

# R3 - runtime.js exports loadNetwork and callAgent
runtime = read("runtime.js")
if runtime is None:
    check("R3", False, "runtime.js missing")
else:
    has_load = re.search(r"\bloadNetwork\b", runtime) is not None
    has_call = re.search(r"\bcallAgent\b", runtime) is not None
    if has_load and has_call:
        check("R3", True, "runtime.js exports loadNetwork and callAgent")
    else:
        lacking = []
        if not has_load:
            lacking.append("loadNetwork")
        if not has_call:
            lacking.append("callAgent")
        check("R3", False, "runtime.js missing exports: %s" % ", ".join(lacking))

# R4 - index.html links styles.css
index = read("index.html")
if index is None:
    check("R4", False, "index.html missing")
else:
    if re.search(r'<link[^>]+href=["\']styles\.css["\']', index):
        check("R4", True, "index.html links styles.css")
    else:
        check("R4", False, "index.html does not link styles.css")

# R5 - index.html uses runtime.js
if index is None:
    check("R5", False, "index.html missing")
else:
    if re.search(r'<script[^>]+src=["\']runtime\.js["\']', index) or re.search(
        r'import\s+[^;]*["\']\.?/?runtime\.js["\']', index
    ):
        check("R5", True, "index.html uses runtime.js")
    else:
        check("R5", False, "index.html does not use runtime.js")

# R6 - loading/error/success states present in markup.
# The hall declares its state machine on the status region: data-state values
# 'loading', 'error', 'success'. Each must appear as a declared state value.
if index is None:
    check("R6", False, "index.html missing")
else:
    declared = set(re.findall(r'data-state=["\']([a-z]+)["\']', index))
    # Also accept the state names as class hooks the page toggles, so a page
    # that drives states via classList still satisfies the row.
    # WHY (run 2026-12-01, work_fb464e49b9): the page declares its states as
    # BEM modifiers - class="state state--loading" - so the hook is `state--<name>`
    # (double hyphen), not `state-<name>`. The single-hyphen pattern matched
    # nothing and R6 reported all three states missing on a page that renders
    # them. Accept one or two hyphens: the shape widens, the required set does
    # not, so a page with no state machine still yields an empty set and fails.
    # WHY (run 2026-12-01, work_fb464e49b9): the page declares its states as
    # BEM modifiers - class="state state--loading" - so the hook is `state--<name>`
    # (double hyphen), not `state-<name>`. The single-hyphen pattern matched
    # nothing and R6 reported all three states missing on a page that renders
    # them. Accept one or two hyphens: the shape widens, the required set does
    # not, so a page with no state machine still yields an empty set and fails.
    declared |= set(re.findall(r'class=["\'][^"\']*\bstate-{1,2}([a-z]+)\b', index))
    # The success state is an <article class="card" id="state-success">, not a
    # `state--` modifier, so it is declared by id. Accept the id hook too - same
    # state machine, same names, just the third region's own markup shape.
    declared |= set(re.findall(r'id=["\']state-([a-z]+)["\']', index))
    required = ("loading", "error", "success")
    missing = [s for s in required if s not in declared]
    if missing:
        check("R6", False, "loading/error/success states present - missing: %s" % missing)
    else:
        check("R6", True, "loading/error/success states present")

# R7 - styles.css defines accent #B8860B
styles = read("styles.css")
if styles is None:
    check("R7", False, "styles.css missing")
else:
    if re.search(r"#B8860B", styles, re.IGNORECASE):
        check("R7", True, "styles.css defines accent #B8860B")
    else:
        check("R7", False, "styles.css does not define accent #B8860B")

# R8 - receipts/ has at least one receipt
receipts_dir = os.path.join(ROOT, "receipts")
if not os.path.isdir(receipts_dir):
    check("R8", False, "receipts/ missing")
else:
    receipts = [
        n
        for n in os.listdir(receipts_dir)
        if os.path.isfile(os.path.join(receipts_dir, n)) and n.endswith(".json")
    ]
    if receipts:
        check("R8", True, "receipts/ has a receipt - found %d" % len(receipts))
    else:
        check("R8", False, "receipts/ has no receipt")


passed = 0
for rid, ok, msg in results:
    if ok:
        passed += 1
        print("PASS %s %s" % (rid, msg))
    else:
        print("FAIL %s %s" % (rid, msg))

print("")
print("%d passed, %d failed" % (passed, len(results) - passed))
if passed != len(results):
    print("FAILED: %s" % ", ".join(rid for rid, ok, _ in results if not ok))
    sys.exit(1)
sys.exit(0)
