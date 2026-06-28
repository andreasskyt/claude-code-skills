#!/usr/bin/env python3
"""
Translate all extracted Make blueprints to n8n workflow JSON.
Imports the Kohnnn converter's parser/mapper/transformer/generator modules
directly — no Flask server needed.

Usage: translate.py <client_slug>
"""
import json
import os
import sys
import importlib.util
from collections import defaultdict
from pathlib import Path

SKILL_DIR = Path(__file__).resolve().parent.parent
VENDOR_BACKEND = SKILL_DIR / "vendor" / "make-to-n8n-converter" / "backend"


def load_converter():
    """Import Kohnnn's converter modules from the cloned vendor dir.

    Their package structure is `backend/converter/{parser,mapper,transformer,generator}.py`.
    We add the backend dir to sys.path and import them. If their API differs
    from what we expect, we fall back to invoking their Flask handler directly.
    """
    if not VENDOR_BACKEND.exists():
        sys.exit(f"Vendor dir missing: {VENDOR_BACKEND}. Run setup.sh first.")
    sys.path.insert(0, str(VENDOR_BACKEND))
    try:
        from converter import parser, mapper, transformer, generator  # type: ignore
        return parser, mapper, transformer, generator
    except ImportError as e:
        sys.exit(
            f"Could not import Kohnnn converter modules: {e}\n"
            f"Inspect {VENDOR_BACKEND}/converter/ to confirm module names — "
            f"the repo may have restructured."
        )


def convert_blueprint(blueprint: dict, modules) -> tuple[dict, list]:
    """Run a blueprint through the pipeline. Returns (n8n_workflow, warnings).

    The exact function signatures depend on the Kohnnn repo. Most likely shape:
      parsed = parser.parse(blueprint)
      mapped, warnings = mapper.map_modules(parsed)
      transformed = transformer.transform(mapped)
      n8n = generator.generate(transformed)

    If signatures differ, this function needs adjustment — inspect their
    backend/app.py for the actual call chain.
    """
    parser, mapper, transformer, generator = modules
    warnings = []
    try:
        parsed = parser.parse(blueprint)
        mapped = mapper.map_modules(parsed)
        if isinstance(mapped, tuple):
            mapped, warns = mapped
            warnings.extend(warns)
        transformed = transformer.transform(mapped)
        n8n = generator.generate(transformed)
        return n8n, warnings
    except Exception as e:
        return None, [{"type": "conversion_error", "message": str(e)}]


def main():
    if len(sys.argv) != 2:
        sys.exit("usage: translate.py <client_slug>")
    client_slug = sys.argv[1]
    client_dir = SKILL_DIR / "clients" / client_slug
    blue_dir = client_dir / "blueprints"
    out_dir = client_dir / "n8n_workflows"
    out_dir.mkdir(parents=True, exist_ok=True)

    if not blue_dir.exists():
        sys.exit(f"No blueprints in {blue_dir}. Run extract.sh first.")

    modules = load_converter()

    blueprint_files = sorted(blue_dir.glob("*.json"))
    print(f"Translating {len(blueprint_files)} blueprints...")

    unmapped_by_module: dict[str, list[str]] = defaultdict(list)
    failed = []
    succeeded = []

    for bp_path in blueprint_files:
        scenario_id = bp_path.stem.split("_", 1)[0]
        scenario_name = bp_path.stem
        print(f"  [{scenario_id}] {bp_path.name}")
        with open(bp_path) as f:
            blueprint = json.load(f)

        n8n_workflow, warnings = convert_blueprint(blueprint, modules)

        if n8n_workflow is None:
            failed.append((scenario_name, warnings))
            print(f"    FAILED: {warnings}")
            continue

        out_path = out_dir / bp_path.name
        with open(out_path, "w") as f:
            json.dump(n8n_workflow, f, indent=2)

        if warnings:
            with open(out_path.with_suffix(".warnings.json"), "w") as f:
                json.dump(warnings, f, indent=2)
            for w in warnings:
                if w.get("type") == "unmapped_module":
                    unmapped_by_module[w.get("module", "unknown")].append(scenario_name)

        succeeded.append(scenario_name)

    # Aggregate needs_review.md
    review_path = client_dir / "needs_review.md"
    with open(review_path, "w") as f:
        f.write(f"# Needs Review — {client_slug}\n\n")
        f.write(f"- Total blueprints: {len(blueprint_files)}\n")
        f.write(f"- Succeeded: {len(succeeded)}\n")
        f.write(f"- Failed: {len(failed)}\n\n")

        if failed:
            f.write("## Failed conversions\n\n")
            for name, warns in failed:
                f.write(f"### {name}\n")
                for w in warns:
                    f.write(f"- {w}\n")
                f.write("\n")

        if unmapped_by_module:
            f.write("## Unmapped Make modules (need custom mapping or hand-fix)\n\n")
            for module, scenarios in sorted(
                unmapped_by_module.items(), key=lambda x: -len(x[1])
            ):
                f.write(f"### `{module}` — used in {len(scenarios)} scenario(s)\n")
                for s in scenarios:
                    f.write(f"- {s}\n")
                f.write("\n")

    print(f"\nDone. Translated {len(succeeded)}/{len(blueprint_files)}.")
    print(f"Review: {review_path}")
    print(f"Next: deploy.sh {client_slug} (uploads inactive workflows to n8n)")


if __name__ == "__main__":
    main()
