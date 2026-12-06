import unittest
from fastapi import HTTPException

from email_generator import generate_email
from matching import calibrate_match_score, compute_match_score
from main import validate_recipient_email
from resume_parser import _extract_skills
from additional_seed_data import EXTRA_STARTUPS
from seed_data import STARTUPS


class MatchingTests(unittest.TestCase):
    def test_display_score_maps_strong_fit_into_good_band_and_preserves_no_profile_zero(self):
        self.assertEqual(calibrate_match_score(3, True), 48)
        self.assertEqual(calibrate_match_score(4, True), 64)
        self.assertEqual(calibrate_match_score(5, True), 80)
        self.assertEqual(calibrate_match_score(52.5, True), 90)
        self.assertEqual(calibrate_match_score(100, False), 0)

    def test_shared_skills_and_industry_raise_match_with_explanation(self):
        profile = {
            "summary": "Building payment products with Python",
            "skills": ["python", "payments"],
            "interests": ["Fintech"],
            "preferred_roles": ["Software Engineer"],
            "education": [],
            "experience": [],
        }
        founder = {"bio": "Building payment APIs", "skills": ["python", "payments"], "education": []}
        startup = {
            "name": "PayCo",
            "industry": "Fintech",
            "description": "Payment infrastructure for businesses",
            "sector_tags": ["payments", "fintech"],
        }

        score, reasons = compute_match_score(profile, founder, startup)

        self.assertGreaterEqual(score, 70)
        self.assertLessEqual(score, 100)
        self.assertTrue(any("Shared skills/interests" in reason for reason in reasons))
        self.assertTrue(any("Aligned with your interests" in reason for reason in reasons))

    def test_empty_profile_has_safe_score_and_fallback_reason(self):
        score, reasons = compute_match_score({}, {}, {"industry": "Climate Tech"})

        self.assertEqual(score, 0)
        self.assertEqual(reasons, ["Relevant opportunity in Climate Tech sector"])

    def test_resume_skills_do_not_match_substrings_or_change_order(self):
        skills = _extract_skills("JavaScript and PyTorch projects".lower())

        self.assertIn("javascript", skills)
        self.assertIn("pytorch", skills)
        self.assertNotIn("java", skills)
        self.assertNotIn("python", skills)


class EmailGenerationTests(unittest.TestCase):
    def test_empty_profile_does_not_invent_experience_or_fail_without_roles(self):
        result = generate_email(
            {"name": "Asha", "preferred_roles": [], "skills": [], "education": [], "experience": [], "interests": []},
            {"name": "Ravi Founder"},
            {"name": "GreenCo", "industry": "Climate Tech", "description": ""},
            [],
        )

        self.assertIn("Exploring opportunities at GreenCo", result["subject"])
        self.assertIn("Hi Ravi,", result["body"])
        self.assertNotIn("I've worked on", result["body"])
        self.assertNotIn("I'm especially interested in", result["body"])

    def test_includes_all_profile_details_and_personalizes_for_startup_domain(self):
        result = generate_email(
            {
                "name": "Asha",
                "summary": "Early-career engineer interested in dependable financial products.",
                "preferred_roles": ["Backend Engineer", "Platform Engineer"],
                "skills": ["Python", "PostgreSQL", "Risk Analysis", "AWS"],
                "education": [
                    {"degree": "B.Tech", "institution": "IIT Madras", "year": 2022},
                    {"raw": "Certificate in Applied Finance, 2023"},
                ],
                "experience": [
                    {"role": "Engineering Intern", "company": "PayCo", "years": "2022"},
                    {"raw": "Research Assistant at the Fintech Lab (2021-2022)"},
                ],
                "projects": [{"name": "Fraud Monitor", "description": "A transaction anomaly dashboard"}],
                "interests": ["Fintech", "Fraud prevention"],
            },
            {"name": "Ravi Founder"},
            {
                "name": "GreenPay",
                "industry": "Fintech",
                "description": "Payment infrastructure for small businesses.",
            },
            ["Shared skills/interests: Python, fintech"],
        )

        for detail in (
            "B.Tech at IIT Madras (2022)",
            "Certificate in Applied Finance, 2023",
            "Engineering Intern at PayCo (2022)",
            "Research Assistant at the Fintech Lab (2021-2022)",
            "Fraud Monitor: A transaction anomaly dashboard",
            "Python, PostgreSQL, Risk Analysis, AWS",
            "Backend Engineer, Platform Engineer",
            "Payment infrastructure for small businesses.",
        ):
            self.assertIn(detail, result["body"])
        self.assertIn("in Fintech", result["body"])


class RecipientEmailTests(unittest.TestCase):
    def test_normalizes_a_valid_recipient_email(self):
        address = validate_recipient_email(" founder@company.in ")

        self.assertEqual(address, "founder@company.in")

    def test_rejects_malformed_recipient_email(self):
        with self.assertRaises(HTTPException) as error:
            validate_recipient_email("not-an-email")

        self.assertEqual(error.exception.status_code, 422)


class SeedDataTests(unittest.TestCase):
    def test_seed_has_100_source_linked_founder_records_without_emails(self):
        startups = STARTUPS + EXTRA_STARTUPS
        founders = [founder for startup in startups for founder in startup["founders"]]

        self.assertEqual(len(founders), 100)
        self.assertTrue(all(not founder["email"] for founder in founders))
        self.assertTrue(all(founder.get("source_link") or startup.get("source_link")
                            for startup in startups for founder in startup["founders"]))


if __name__ == "__main__":
    unittest.main()
