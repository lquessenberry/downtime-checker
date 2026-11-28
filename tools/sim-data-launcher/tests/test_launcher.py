"""Scaffold, schema, claim, and branch-safety tests. No network."""

from __future__ import annotations

import json
import subprocess
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

from sim_data_launcher.claims import apply_claim, is_stale, pick_section
from sim_data_launcher.gitrepo import GitRepo, author_identity
from sim_data_launcher.progress import count_checked, parse, set_checked
from sim_data_launcher.prompt import build_prompt
from sim_data_launcher.safety import SafetyError, path_allowed, reset_allowed, scrub
from sim_data_launcher.sections import (
    CLAIMS_PATH,
    DATA_BRANCH,
    PROD_BRANCH,
    build_catalog,
    build_claims,
    render_progress,
    write_scaffold,
)
from sim_data_launcher.validate import check_schemas, validate_data

REPO = Path(__file__).resolve().parents[3]
DISCLAIMER = "Illustrative simulation, not a prediction."
SOURCE = {
    "title": "WHO Measles fact sheet",
    "url": "https://www.who.int/news-room/fact-sheets/detail/measles",
    "accessed": "2026-11-28",
}


def disease(**over):
    record = {
        "id": "measles",
        "schema_version": 1,
        "kind": "disease",
        "name": "Measles",
        "aliases": [],
        "category": "airborne",
        "route": {"primary": "airborne", "detail": "Fixture route.", "sources": [SOURCE]},
        "contagious": True,
        "r0": None,
        "spread_model": "seir",
        "spread_note": None,
        "serial_interval": None,
        "incubation": {
            "low": None,
            "high": None,
            "typical": 1,
            "unit": "days",
            "note": "Shape fixture, not a catalog value.",
            "sources": [SOURCE],
        },
        "latent_period": None,
        "infectious_period": None,
        "asymptomatic_fraction": None,
        "time_to_death": None,
        "symptom_stages": [],
        "cfr_untreated": None,
        "cfr_treated": None,
        "hospitalization_fraction": None,
        "critical_fraction": None,
        "age_modifiers": None,
        "seasonality": None,
        "historical_tags": [],
        "countermeasures_public": ["vaccine"],
        "disclaimer": DISCLAIMER,
        "last_reviewed": "2026-11-28",
    }
    record.update(over)
    return record


class CatalogTests(unittest.TestCase):
    def test_counts_and_progress_cover_every_item(self):
        catalog = build_catalog()
        progress = render_progress()
        parsed = parse(progress)
        self.assertEqual([section["id"] for section in catalog["sections"]], list(parsed))
        for section in catalog["sections"]:
            ids = [item["id"] for item in section["items"]]
            self.assertEqual(list(parsed[section["id"]]), ids)
            for item in section["items"]:
                self.assertIn(item["name"], progress)

    def test_foundation_starts_checked(self):
        done, total = count_checked(render_progress(), "00-foundation")
        self.assertEqual((done, total), (6, 6))
        done, total = count_checked(render_progress(), "diseases-airborne")
        self.assertEqual((done, total), (0, 17))

    def test_checkbox_updates_the_header(self):
        updated = set_checked(render_progress(), "diseases-airborne", "measles", True)
        done, total = count_checked(updated, "diseases-airborne")
        self.assertEqual((done, total), (1, 17))
        self.assertIn("## diseases-airborne (1/17)", updated)

    def test_claims_match_the_schema(self):
        claims = build_claims("2026-11-28T12:00:00Z", "willlccasey")
        errors = validate_data(claims, "claims.schema.json", REPO)
        self.assertEqual(errors, [])
        self.assertEqual(claims["sections"]["00-foundation"]["status"], "done")
        self.assertEqual(claims["sections"]["chem-nerve"]["status"], "available")
        self.assertEqual(claims["stale_after_minutes"], 120)


class SchemaTests(unittest.TestCase):
    def test_schemas_are_draft_2020(self):
        self.assertEqual(check_schemas(REPO), [])

    def test_disease_fixture_and_rejections(self):
        errors = validate_data(
            disease(),
            "disease.schema.json",
            REPO,
            kind="disease",
            rel_path="globalstatus/data-sim/diseases/airborne/measles.json",
        )
        self.assertEqual(errors, [])
        banned = disease()
        banned["ld50"] = 1
        errors = validate_data(banned, "disease.schema.json", REPO, kind="disease")
        self.assertTrue(any("forbidden" in error for error in errors))
        wide = disease(incubation={
            "low": 9,
            "high": 2,
            "typical": 4,
            "unit": "days",
            "sources": [SOURCE],
        })
        errors = validate_data(wide, "disease.schema.json", REPO)
        self.assertTrue(any("low is greater than high" in error for error in errors))
        extra = disease(cdc_category="A")
        errors = validate_data(extra, "disease.schema.json", REPO)
        self.assertTrue(errors)

    def test_table3_cannot_collapse_to_one_pad(self):
        empty = {"pad_km_day": None, "pad_km_night": None, "pad_mi_day": None, "pad_mi_night": None}
        record = {
            "id": "chlorine",
            "schema_version": 1,
            "kind": "chemical",
            "name": "Chlorine",
            "aliases": [],
            "class": "choking",
            "un_number": "1017",
            "erg_2024_guide": None,
            "erg_distances": {
                "kind": "table3",
                "class_name": None,
                "initial_isolation_m": None,
                "small": empty,
                "large": empty,
                "table3_note": "Official distances vary by container, wind, and day or night.",
                "table3_rows": [
                    {
                        "container": "rail car",
                        "wind_or_size": None,
                        "day_night": "day",
                        "distance": 1,
                        "unit": "km",
                        "sources": [SOURCE],
                    }
                ],
                "note": None,
                "sources": [SOURCE],
            },
            "route": None,
            "onset": None,
            "persistence": None,
            "stage_effects": [],
            "lethality_description": "Qualitative public description only.",
            "release_size_allowed": ["small", "large"],
            "historical_tags": [],
            "disclaimer": DISCLAIMER,
            "last_reviewed": "2026-11-28",
        }
        errors = validate_data(
            record,
            "chemical.schema.json",
            REPO,
            kind="chemical",
            rel_path="globalstatus/data-sim/chem/choking/chlorine.json",
        )
        self.assertEqual(errors, [])
        record["erg_distances"]["small"] = {
            "pad_km_day": 0.3,
            "pad_km_night": None,
            "pad_mi_day": None,
            "pad_mi_night": None,
        }
        errors = validate_data(record, "chemical.schema.json", REPO, kind="chemical")
        self.assertTrue(errors)

    def test_routes_note_is_exact(self):
        record = {
            "schema_version": 1,
            "note": "Illustrative historical air graph; OpenFlights routes are frozen around 2014, not a live schedule.",
            "trim_rule": "Major hubs only.",
            "attribution": "OpenFlights",
            "routes": [{"airline": "AA", "src": "JFK", "dst": "LHR", "equipment": None}],
        }
        self.assertEqual(validate_data(record, "geo-route.schema.json", REPO), [])


class ClaimTests(unittest.TestCase):
    def setUp(self):
        self.claims = build_claims("2026-11-28T12:00:00Z", "willlccasey")
        self.order = list(self.claims["sections"])
        self.now = datetime(2026, 11, 28, 12, 0, tzinfo=timezone.utc)

    def test_start_takes_the_first_free_section(self):
        chosen, reason = pick_section(self.claims, self.order, "lee", self.now)
        self.assertEqual((chosen, reason), ("diseases-airborne", "claim"))

    def test_held_section_wins(self):
        apply_claim(self.claims, "chem-nerve", "lee", "2026-11-28T12:00:00Z", 0)
        chosen, reason = pick_section(self.claims, self.order, "lee", self.now)
        self.assertEqual((chosen, reason), ("chem-nerve", "held"))

    def test_someone_elses_fresh_claim_is_skipped(self):
        apply_claim(self.claims, "diseases-airborne", "lee", "2026-11-28T12:00:00Z", 1)
        chosen, _reason = pick_section(self.claims, self.order, "willlccasey", self.now)
        self.assertEqual(chosen, "diseases-droplet")

    def test_stale_claim_can_be_taken(self):
        apply_claim(self.claims, "diseases-airborne", "lee", "2026-11-28T08:00:00Z", 3)
        self.claims["sections"]["diseases-airborne"]["heartbeat_at"] = "2026-11-28T08:00:00Z"
        later = self.now + timedelta(hours=3)
        self.assertTrue(is_stale(self.claims["sections"]["diseases-airborne"], later, 120))
        chosen, _reason = pick_section(self.claims, self.order, "willlccasey", later)
        self.assertEqual(chosen, "diseases-airborne")

    def test_claim_section_applies_the_mutator(self):
        from sim_data_launcher.sections import CATALOG_PATH, PROGRESS_PATH, build_catalog, render_progress
        from sim_data_launcher.worker import Log, claim_section

        class FakeGit:
            def __init__(self):
                self.login = "willlccasey"
                self.claims = build_claims("2026-11-28T12:00:00Z", "willlccasey")
                self.messages: list[str] = []

            def sync(self) -> None:
                return None

            def read_claims(self) -> dict:
                return json.loads(json.dumps(self.claims))

            def mutate_claims(self, mutator, message: str) -> bool:
                self.messages.append(message)
                mutator(self.claims)
                return True

        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp)
            (repo / CATALOG_PATH).parent.mkdir(parents=True)
            (repo / CATALOG_PATH).write_text(json.dumps(build_catalog()), encoding="utf-8")
            (repo / PROGRESS_PATH).write_text(render_progress(), encoding="utf-8")
            config = repo / "tools" / "sim-data-launcher" / "config.json"
            config.parent.mkdir(parents=True, exist_ok=True)
            config.write_text('{"mirror_issues": false}\n', encoding="utf-8")
            git = FakeGit()
            chosen = claim_section(repo, git, Log(repo / "log.txt"), None)
        self.assertEqual(chosen, "diseases-airborne")
        self.assertEqual(git.claims["sections"]["diseases-airborne"]["status"], "claimed")
        self.assertEqual(git.claims["sections"]["diseases-airborne"]["claimed_by"], "willlccasey")
        self.assertIn("claim diseases-airborne as willlccasey", git.messages[0])

    def test_finalize_waits(self):
        for section_id, entry in self.claims["sections"].items():
            if section_id != "99-finalize":
                entry["status"] = "done"
                entry["claimed_by"] = "willlccasey"
                entry["done_at"] = "2026-11-28T12:00:00Z"
        chosen, _reason = pick_section(self.claims, self.order, "lee", self.now)
        self.assertEqual(chosen, "99-finalize")


class SafetyTests(unittest.TestCase):
    def test_paths_and_reset(self):
        self.assertTrue(path_allowed("globalstatus/data-sim/diseases/airborne/measles.json"))
        self.assertTrue(path_allowed("docs/simulator-data-plan.md"))
        self.assertTrue(path_allowed("tools/sim-data-launcher/README.md"))
        self.assertFalse(path_allowed("globalstatus/index.html"))
        self.assertFalse(path_allowed("globalstatus/data/outages-cache.json"))
        self.assertFalse(path_allowed(".github/workflows/deploy.yml"))
        self.assertFalse(path_allowed("tools/sim-data-launcher/.local/state.json"))
        self.assertFalse(path_allowed("tools/sim-data-launcher/config.json"))
        self.assertTrue(reset_allowed([CLAIMS_PATH], []))
        self.assertFalse(reset_allowed([CLAIMS_PATH, "globalstatus/data-sim/diseases/airborne/measles.json"], []))
        self.assertFalse(reset_allowed([CLAIMS_PATH], ["globalstatus/data-sim/PROGRESS.md"]))

    def test_identity(self):
        self.assertEqual(author_identity("willlccasey", "other", "other@example.com"), ("Will Casey", "212274135+willlccasey@users.noreply.github.com"))
        self.assertEqual(author_identity("lee", "Lee Example", "lee@example.com"), ("Lee Example", "lee@example.com"))
        with self.assertRaises(SafetyError):
            author_identity("lee", "Will Casey", "lee@example.com")

    def test_scrub_hides_tokens(self):
        self.assertNotIn("ghp_secretvalue", scrub("token ghp_secretvalue"))

    def test_branch_names(self):
        from sim_data_launcher.safety import assert_data_branch

        assert_data_branch(DATA_BRANCH, None)
        assert_data_branch(DATA_BRANCH, "origin/data/simulators")
        with self.assertRaises(SafetyError):
            assert_data_branch(PROD_BRANCH, None)
        with self.assertRaises(SafetyError):
            assert_data_branch(DATA_BRANCH, "origin/feat/globalstatus-prod")

    def test_prompt_points_at_one_file(self):
        section = build_catalog()["sections"][1]
        text = build_prompt(section, section["items"][0])
        self.assertIn("globalstatus/data-sim/diseases/airborne/measles.json", text)
        self.assertIn(DISCLAIMER, text)
        chlorine = next(
            item
            for section in build_catalog()["sections"]
            if section["id"] == "chem-choking"
            for item in section["items"]
            if item["id"] == "chlorine"
        )
        choking = next(section for section in build_catalog()["sections"] if section["id"] == "chem-choking")
        chem_text = build_prompt(choking, chlorine)
        self.assertIn("Table 3", chem_text)
        self.assertNotIn("LD50", chem_text)


class GitSafetyTests(unittest.TestCase):
    def test_push_stays_on_the_data_branch(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            bare = root / "bare.git"
            work = root / "work"
            subprocess.check_call(["git", "init", "--bare", "-b", DATA_BRANCH, str(bare)], stdout=subprocess.DEVNULL)
            subprocess.check_call(["git", "init", "-b", DATA_BRANCH, str(work)], stdout=subprocess.DEVNULL)
            subprocess.check_call(["git", "-C", str(work), "remote", "add", "origin", str(bare)])
            probe = work / "globalstatus" / "data-sim"
            probe.mkdir(parents=True)
            (probe / "probe.txt").write_text("ok\n", encoding="utf-8")
            repo = GitRepo(work, ("Test User", "test@example.com"), "tester")
            self.assertTrue(repo.commit_and_push(["globalstatus/data-sim/probe.txt"], "data(00-foundation): probe"))
            branches = subprocess.check_output(["git", "--git-dir", str(bare), "branch"], text=True)
            self.assertIn(DATA_BRANCH, branches)
            self.assertNotIn(PROD_BRANCH, branches)
            with self.assertRaises(SafetyError):
                repo.commit_paths(["globalstatus/index.html"], "nope")


class ScaffoldTests(unittest.TestCase):
    def test_checked_in_files_match_the_generator(self):
        catalog = json.loads((REPO / "globalstatus/data-sim/catalog.json").read_text(encoding="utf-8"))
        self.assertEqual(catalog["sections"], build_catalog()["sections"])
        claims = json.loads((REPO / "globalstatus/data-sim/CLAIMS.json").read_text(encoding="utf-8"))
        self.assertEqual(validate_data(claims, "claims.schema.json", REPO), [])
        self.assertEqual(claims["sections"]["00-foundation"]["status"], "done")
        for section_id, entry in claims["sections"].items():
            if section_id != "00-foundation":
                self.assertEqual(entry["status"], "available", section_id)
        progress = (REPO / "globalstatus/data-sim/PROGRESS.md").read_text(encoding="utf-8")
        self.assertEqual(parse(progress).keys(), parse(render_progress()).keys())
        write_scaffold  # referenced so an unused import is not the only use
        routes = json.loads((REPO / "globalstatus/data-sim/geo/routes/index.json").read_text(encoding="utf-8"))
        self.assertIn("2014", routes["note"])


class TimerTests(unittest.TestCase):
    def test_parse_duration(self):
        from sim_data_launcher.worker import format_duration, parse_duration

        self.assertEqual(parse_duration("2h30m"), 2 * 3600 + 30 * 60)
        self.assertEqual(parse_duration("2:30"), 2 * 3600 + 30 * 60)
        self.assertEqual(parse_duration("2 hours and 30 minutes"), 2 * 3600 + 30 * 60)
        self.assertEqual(parse_duration("45m"), 45 * 60)
        self.assertEqual(parse_duration("1 hour"), 3600)
        self.assertEqual(parse_duration("0"), 0)
        self.assertEqual(parse_duration(""), 0)
        self.assertEqual(parse_duration(None), 0)
        self.assertEqual(format_duration(2 * 3600 + 30 * 60), "2 hours 30 minutes")
        with self.assertRaises(ValueError):
            parse_duration("later")
        with self.assertRaises(ValueError):
            parse_duration("2:99")

    def test_expired_timer_does_not_leave_the_agent_running(self):
        import time

        from sim_data_launcher.worker import Control, Log, _run_agent

        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp)
            control = Control()
            control.arm(1)
            log = Log(repo / "launcher.log")
            section = {"id": "01-test", "title": "Test", "kind": "disease", "schema": "disease.schema.json"}
            item = {"id": "measles", "name": "Measles", "file": "globalstatus/data-sim/diseases/measles.json"}
            started = time.monotonic()
            code = _run_agent(repo, "sleep 30", section, item, control, log)
            self.assertLess(time.monotonic() - started, 8)
            self.assertNotEqual(code, 0)
            self.assertTrue(control.timed_out())

    def test_control_deadline_sets_pause(self):
        import time

        from sim_data_launcher.worker import Control

        control = Control()
        control.arm(0)
        self.assertFalse(control.timed_out())
        self.assertIsNone(control.remaining())
        control.arm(2 * 3600 + 30 * 60)
        self.assertGreater(control.remaining() or 0, 8000)
        self.assertFalse(control.pause)
        control.deadline = time.monotonic() - 1
        self.assertTrue(control.timed_out())
        self.assertTrue(control.pause)
        self.assertTrue(control.expired)


if __name__ == "__main__":
    unittest.main()
