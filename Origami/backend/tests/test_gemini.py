"""Gemini conditioning: model fallback order and what happens when it is unavailable."""

import asyncio
from types import SimpleNamespace

import pytest
from google.genai import errors as genai_errors
from PIL import Image

from app import pipeline
from app.schemas import GenerationRequest, PipelineError
from test_api import create_sample_image_base64


def api_error(code: int, message: str) -> genai_errors.APIError:
    return genai_errors.APIError(code, {"error": {"code": code, "message": message}})


@pytest.fixture
def gemini(monkeypatch):
    """Replaces the Gemini client. Each reply is text, or an error to raise."""
    calls: list[str] = []
    replies: list[str | Exception] = []

    def generate_content(model, contents):
        calls.append(model)
        reply = replies.pop(0)
        if isinstance(reply, Exception):
            raise reply
        return SimpleNamespace(text=reply)

    fake = SimpleNamespace(models=SimpleNamespace(generate_content=generate_content))
    monkeypatch.setattr(pipeline.genai, "Client", lambda api_key: fake)
    monkeypatch.setattr(pipeline.time, "sleep", lambda _: None)
    return SimpleNamespace(calls=calls, replies=replies)


def describe() -> str:
    return pipeline._describe_image(Image.new("RGB", (8, 8)), None, "key")


def test_uses_the_next_model_when_one_is_not_found(gemini):
    gemini.replies += [api_error(404, "model is not found"), "red paper swan"]
    assert describe() == "red paper swan"
    assert gemini.calls == pipeline._GEMINI_MODELS[:2]


def test_uses_the_next_model_when_quota_is_used_up(gemini):
    gemini.replies += [api_error(429, "RESOURCE_EXHAUSTED: quota"), "red paper swan"]
    assert describe() == "red paper swan"
    assert gemini.calls == pipeline._GEMINI_MODELS[:2]


def test_retries_the_same_model_when_it_is_busy(gemini):
    gemini.replies += [api_error(503, "overloaded"), "red paper swan"]
    assert describe() == "red paper swan"
    assert gemini.calls == pipeline._GEMINI_MODELS[:1] * 2


def test_stops_at_once_when_the_key_is_rejected(gemini):
    gemini.replies += [api_error(400, "API key not valid. Please pass a valid API key.")]
    with pytest.raises(PipelineError, match="API key not valid"):
        describe()
    assert len(gemini.calls) == 1


@pytest.mark.parametrize("prompt, label", [("a paper swan", "a paper swan"), (None, "3D model")])
def test_still_generates_without_a_gemini_key(monkeypatch, prompt, label):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.setattr(pipeline, "_generate_mesh", lambda *_: ("Z2xi", False))
    request = GenerationRequest(image_base64=create_sample_image_base64(), prompt=prompt)
    response = asyncio.run(pipeline.generate_model(request))
    assert response.detected_label == label
    assert response.glb_base64 == "Z2xi"
