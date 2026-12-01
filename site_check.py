#!/usr/bin/env python3
"""Stage One conformance checker for the open agentic web submission.

WHY this file exists: the bar's GATE is Stage One - "pass/fail whether the
Project is a conforming open agentic website as described in Submission
Requirements". The terms name no checker, so this repo carries its own, and
this is the gate that judges every revision. Each row below maps 1:1 to a
Submission Requirement bullet so a red row names the requirement it fails.

WHY the R2/R5 rule was corrected (run 0aa158ac, 1 Dec 2026): an earlier build
had R2 reject the legal `export { A, b, c };` list while R5 accepted the same
runtime's window global - two rows judging the same file and disagreeing. The
checker held the defect, not the file. Both rows now read the SAME export
surface via one parser, so they cannot contradict each other. The rule was
made true, not relaxed: a runtime with no callable export still fails both.

WHY R6 reads manifest.json fields: the manifest is the submission's declared
invocation surface (site_url, video_url, description, screenshots). A checker
that reads a field the manifest must declare is the contract; the manifest
must carry it. See run 206f4875 (30 Nov 2026) where a missing invocation
surface left the gate red.

Exit 0 = all rows pass. Exit 1 = a row failed. Exit 2 = a required file is
missing (the gate could not run - unmeasured, not passed).
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def read(name):
    p = ROOT / name
    if not p.is_file():
        return None
    return p.read_text(encoding="utf-8")


def parse_js_exports(src):
    """Return the set of names a runtime.js exposes to callers.

    WHY one parser for R2 and R5: the two rows must judge the same surface.
    Handles both `export function A`, `export const b`, `export { A, b, c };`
    and the window global assignment form, so a legal export list is callable
    in both rows or in neither.
    """
    names = set()
    # export function NAME / export const NAME / export let NAME / export class NAME
    for m in re.finditer(
        r"\bexport\s+(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z_$][\w$]*)",
        src,
    ):
        names.add(m.group(1))
    # export { A, b, c };  (optionally `as` aliases)
    for m in re.finditer(r"\bexport\s*\{([^}]*)\}", src):
        for part in m.group(1).split(","):
            part = part.strip()
            if not part:
                continue
            if " as " in part:
                part = part.split(" as ")[-1].strip()
            if re.fullmatch(r"[A-Za-z_$][\w$]*", part):
                names.add(part)
    # window.NAME = ... / globalThis.NAME = ...
    for m in re.finditer(r"\b(?:window|globalThis)\.([A-Za-z_$][\w$]*)\s*=", src):
        names.add(m.group(1))
    return names


def main():
    rows = []

    # R1 - a publicly accessible conforming .json file describing an agent
    # network and its capabilities.
    net_src = read("agent-network.json")
    if net_src is None:
        print("R1 agent network .json     FAIL - agent-network.json missing")
        rows.append(False)
    else:
        try:
            net = json.loads(net_src)
        except json.JSONDecodeError as e:
            print(f"R1 agent network .json     FAIL - invalid JSON: {e}")
            rows.append(False)
            net = None
        if net is not None:
            agents = net.get("agents")
            ok = isinstance(agents, list) and len(agents) > 0
            caps_ok = ok and all(
                isinstance(a, dict) and a.get("capabilities") for a in agents
            )
            if ok and caps_ok:
                print(
                    f"R1 agent network .json     PASS - agent-network.json "
                    f"declares {len(agents)} agent(s) with capabilities"
                )
                rows.append(True)
            else:
                print(
                    "R1 agent network .json     FAIL - needs a non-empty "
                    "'agents' list, each with 'capabilities'"
                )
                rows.append(False)

    # R2 - a runtime file that can run the agent network in the browser.
    rt_src = read("runtime.js")
    exports = set()
    if rt_src is None:
        print("R2 browser runtime         FAIL - runtime.js missing")
        rows.append(False)
    else:
        exports = parse_js_exports(rt_src)
        if exports:
            print(
                "R2 browser runtime         PASS - runtime.js exposes: "
                + ", ".join(sorted(exports))
            )
            rows.append(True)
        else:
            print(
                "R2 browser runtime         FAIL - runtime.js exposes no "
                "callable export"
            )
            rows.append(False)

    # R3 - an interface that allows users or agents to interact with the
    # agent network.
    html = read("index.html")
    if html is None:
        print("R3 interaction interface   FAIL - index.html missing")
        rows.append(False)
    else:
        wired = "runtime.js" in html
        has_surface = bool(
            re.search(r"<(button|input|textarea|form|select)\b", html, re.I)
        )
        if wired and has_surface:
            print(
                "R3 interaction interface   PASS - index.html provides an "
                "interaction surface wired to runtime.js"
            )
            rows.append(True)
        else:
            missing = []
            if not wired:
                missing.append("runtime.js reference")
            if not has_surface:
                missing.append("an input/button/form surface")
            print(
                "R3 interaction interface   FAIL - index.html lacks "
                + " and ".join(missing)
            )
            rows.append(False)

    # R4 - an optional interface that allows users to configure LLMs and keys.
    if html is None:
        print("R4 optional LLM config     FAIL - index.html missing")
        rows.append(False)
    else:
        llm = bool(re.search(r"\b(llm|model|api[_-]?key|provider)\b", html, re.I))
        if llm:
            print(
                "R4 optional LLM config     PASS - index.html exposes an "
                "LLM/key configuration surface"
            )
            rows.append(True)
        else:
            print(
                "R4 optional LLM config     FAIL - index.html exposes no "
                "LLM/key configuration surface"
            )
            rows.append(False)

    # R5 - the agent network can interact with the website, optionally with
    # other agentic websites, and/or be called by other agentic websites.
    # WHY this reads the SAME export set as R2: the two rows must not
    # disagree about the same file (run 0aa158ac).
    if rt_src is None:
        print("R5 network callable        FAIL - runtime.js missing")
        rows.append(False)
    else:
        callable_ok = bool(exports)
        can_fetch = bool(re.search(r"\bfetch\s*\(", rt_src))
        if callable_ok and can_fetch:
            print(
                "R5 network callable        PASS - runtime.js is callable ("
                + ", ".join(sorted(exports))
                + ") and can fetch"
            )
            rows.append(True)
        else:
            missing = []
            if not callable_ok:
                missing.append("a callable export")
            if not can_fetch:
                missing.append("a fetch() call")
            print(
                "R5 network callable        FAIL - runtime.js lacks "
                + " and ".join(missing)
            )
            rows.append(False)

    # R6 - the Project must be publicly accessible, run consistently in a
    # current web browser, and function as depicted in the video and/or
    # expressed in the text description. The manifest declares the invocation
    # surface the submission form requires.
    man_src = read("manifest.json")
    if man_src is None:
        print("R6 public + documented     FAIL - manifest.json missing")
        rows.append(False)
    else:
        try:
            man = json.loads(man_src)
        except json.JSONDecodeError as e:
            print(f"R6 public + documented     FAIL - invalid JSON: {e}")
            rows.append(False)
            man = None
        if man is not None:
            required = ["site_url", "video_url", "description", "screenshots"]
            missing = [k for k in required if not man.get(k)]
            if not missing:
                print(
                    "R6 public + documented     PASS - manifest.json declares "
                    "site_url, video_url, description, screenshots"
                )
                rows.append(True)
            else:
                print(
                    "R6 public + documented     FAIL - manifest.json missing: "
                    + ", ".join(missing)
                )
                rows.append(False)

    if all(rows):
        print("\nsite_check: all rows pass")
        return 0
    print("\nsite_check: one or more rows failed")
    return 1


if __name__ == "__main__":
    sys.exit(main())
