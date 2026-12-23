"""Parcours simple : règle d'adaptation, cohérence avec le moteur détaillé, pages réellement exécutées."""
from __future__ import annotations

from pathlib import Path

import pytest
from streamlit.testing.v1 import AppTest

from components.plan_data import strategies
from core.investor import simple_plan as S
from core.investor.demo import demo_prices
from core.investor.formats import money
from core.investor.planner import Planner
from core.investor.profile import ACCEPTED_LOSS, ORDER, QUESTIONS, YEARS

D = demo_prices("MA", "MAD")


def answers(crash=1, achat=1, suivi=1, horizon=2, perte=1):
    return {"market": "MA", "currency": "MAD", "residence": "MA", "initial": 50_000.0, "monthly": 1_000.0,
            "answers": dict(crash=crash, achat=achat, suivi=suivi, horizon=horizon, perte=perte)}


def same(i, **kw):
    return {**dict(crash=i, achat=i, suivi=i, horizon=i, perte=i), **kw}


ALL_A, ALL_C, ALL_D = same(0), same(2), same(3)


def build(**kw):
    inv = answers(**kw)
    S.set_profile(inv)
    return inv, S.build(inv, D, strategies, demo=True)


def test_screens_cover_every_question():
    assert [k for k, *_ in S.SCREENS] == ["montants"] + [k for k, *_ in QUESTIONS]
    assert all(len(opts) == 4 for *_, opts in S.SCREENS[1:])
    assert ACCEPTED_LOSS == [0.05, 0.20, 0.40, 1.0] and len(YEARS) == 4


@pytest.mark.parametrize("perte", [0, 1, 2, 3])
@pytest.mark.parametrize("others", [1, 3])
def test_plan_never_exceeds_accepted_loss(perte, others):
    inv, p = build(**same(others, perte=perte))
    assert p.ok and inv["horizon"] == YEARS[others]
    assert p.worst * p.share <= p.accepted + 1e-9


# ------------------------------------------------------------------ le profil affiché varie avec les réponses
PEOPLE = {
    "Sécuritaire": ALL_A,
    "Équilibré": same(1),
    "Croissance": ALL_C,
    "Spéculateur": ALL_D,
    # Croissance, mais n'accepte que 20 % de baisse : le profil reste Croissance, seul le plan est plus prudent
    "Croissance, plan prudent": {**ALL_C, "perte": 1},
    "Spéculateur, plan prudent": {**ALL_D, "perte": 0},
}


@pytest.mark.parametrize("expected", PEOPLE)
def test_investor_profile_is_kept_when_the_plan_is_made_safer(expected):
    inv, p = build(**PEOPLE[expected])
    mine = expected.split(",")[0]
    assert p.ok and inv["nom_profil"] == mine
    if p.profile != p.investor:
        assert mine in p.adapted and S.SHORT_PROFILE[p.profile] in p.adapted


@pytest.mark.parametrize("expected", PEOPLE)
def test_result_page_title_is_the_investor_profile(app, expected):
    app.session_state["inv"] = answers(**PEOPLE[expected])
    app.run()
    app.switch_page("views/investor/plan.py").run()
    assert not app.exception
    assert any(f"Votre profil\u00a0: {expected.split(',')[0]}" in m.value for m in app.markdown)


@pytest.mark.parametrize("page", ["plan", "journey"])
def test_questionnaire_can_be_completed_by_clicking(app, page):
    """Parcours réel : chaque écran affiche 4 réponses et la dernière mène au résultat."""
    app.run()
    app.switch_page(f"views/investor/{page}.py").run()
    if page == "journey":
        app.session_state["inv"] = {**app.session_state["inv"], "step": 1, "reached": 1, "q": 0}
        app.run()
        for _ in range(6):
            if app.radio and str(app.radio[0].key).startswith("q_"):
                assert len(app.radio[0].options) == 4
                app.radio[0].set_value(2).run()
            app.button(key="q_next").click().run()
            assert not app.exception
    else:
        next(b for b in app.button if b.label == "Continuer").click().run()
        for k, *_ in QUESTIONS:
            app.button(key=f"s_{k}_3").click().run()
            assert not app.exception
    text = " ".join(m.value for m in app.markdown)
    assert ("Croissance" if page == "journey" else "Votre profil\u00a0: Spéculateur") in text


def test_old_draft_keeps_amounts_but_asks_the_new_questions(tmp_path):
    from backend import store
    from core.investor.accounts import Accounts
    acc = Accounts(tmp_path)
    acc.create("salma", "abcdef12", "abcdef12", "Salma")
    old = {"initial": 20_000, "horizon": 8, "ecran": 8, "profile": "modere", "emergency": "oui",
           "answers": {"horizon": 2, "objectif": 2, "reaction": 2, "capacite": 2, "connaissance": 2}}
    store.save_draft(acc.db, "salma", old)
    d = acc.draft("salma")
    assert d["initial"] == 20_000 and "horizon" not in d and "answers" not in d and "ecran" not in d
    acc.save_draft("salma", answers())
    assert acc.draft("salma")["answers"] == answers()["answers"]


def test_emergency_fund_is_always_reminded_and_never_blocks():
    _, p = build()
    assert p.ok and p.profile == p.investor == "equilibre"
    assert any("3 à 6 mois" in c for c in p.checks) and any("À éviter avec votre profil" in c for c in p.checks)


def test_partial_investment_reduces_amounts_and_is_explained():
    _, p = build(**ALL_A)
    assert 0 < p.share < 1 and p.inv["initial"] == pytest.approx(50_000 * p.share, abs=100)
    assert "placez seulement" in p.adapted


def test_no_loss_accepted_means_no_market_plan(monkeypatch):
    monkeypatch.setattr("core.investor.profile.ACCEPTED_LOSS", [0.0, 0.20, 0.40, 1.0])
    _, p = build(**ALL_A)
    assert not p.ok


def test_less_risk_never_raises_risk():
    inv, p = build(**ALL_C)
    i = ORDER.index(p.profile)
    assert i > 0
    q = S.build(inv, D, strategies, True, ORDER[i - 1])
    assert q.worst <= p.worst + 1e-9


def test_same_numbers_as_detailed_engine():
    inv, p = build(**ALL_C)
    engine = Planner(inv, True)
    res = engine.results(strategies(engine, D["prix"]), D)
    assert res["pj"].resume.loc[10, "Médian"] == pytest.approx(p.res["pj"].resume.loc[10, "Médian"])
    assert engine.build_plan(res)["resume"]["median"] == pytest.approx(p.res["pj"].resume.loc[10, "Médian"])


def test_incomplete_answers():
    inv = answers()
    assert S.complete(inv)
    del inv["answers"]["suivi"]
    assert not S.complete(inv)


def test_money_has_no_negative_zero():
    assert money(-0.2, "MAD") == money(0, "MAD")


# ------------------------------------------------------------------ pages (données fictives, base temporaire)
PAGES = ["home", "plan", "assets", "account", "tools", "follow", "portfolio", "simulator", "compare", "journey",
         "decision_help", "explorer", "dashboard", "markets_page", "glossary", "example", "method", "presentation"]


@pytest.fixture
def app(tmp_path, monkeypatch):
    import backend.db as db
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setattr(db, "LOCAL_FILE", tmp_path / "accounts.db")
    at = AppTest.from_file(str(Path(__file__).resolve().parents[1] / "app.py"), default_timeout=60)
    at.session_state["authenticated"] = True
    at.session_state["demo"] = True
    at.session_state["user"] = None
    at.session_state["user_name"] = "Invité"
    return at


@pytest.mark.parametrize("page", PAGES)
def test_page_runs_without_error(app, page):
    app.run()
    app.switch_page(f"views/investor/{page}.py").run()
    assert not app.exception, app.exception[0].value


def test_result_page_shows_plan(app):
    app.session_state["inv"] = answers()
    app.run()
    app.switch_page("views/investor/plan.py").run()
    assert not app.exception
    assert any("Votre profil" in m.value for m in app.markdown)


def test_unaffordable_share_is_explained_in_plain_words():
    from types import SimpleNamespace as N
    from core.investor.simple_plan import _result
    suit = N(controles=[N(code="achetable", etat="echec", libelle="Budget", detail="45 % ne peut pas être achetée (0 part).")])
    text = _result({"profile": "modere"}, True, {}, suit, .1, .15).checks[0]
    assert "fractions de part" in text and "0 part" not in text


def test_returning_user_is_told_when_the_database_is_down(monkeypatch):
    import streamlit as st
    from streamlit.testing.v1 import AppTest
    from pathlib import Path
    from backend.db import BackendUnavailable
    from core.investor.accounts import Accounts
    from components import session

    def down(self, token):
        raise BackendUnavailable("Base injoignable.")
    monkeypatch.setattr(Accounts, "resume_session", down)
    monkeypatch.setattr(session, "st", type("S", (), {"session_state": st.session_state,
                                                       "context": type("C", (), {"cookies": {session.COOKIE: "x"}})})())
    at = AppTest.from_file(str(Path(__file__).resolve().parents[1] / "app.py"), default_timeout=30).run()
    assert not at.exception and "momentanément inaccessible" in at.error[0].value
