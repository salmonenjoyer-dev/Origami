"""Outline sketches are shaded by a free Space before the 3D step. Pictures are left alone."""

import asyncio
import base64
import io
import json
from types import SimpleNamespace

import pytest
from PIL import Image, ImageDraw

from app import pipeline
from app.schemas import GenerationRequest

SIZE = (486, 410)  # the studio canvas


def to_base64(image: Image.Image) -> str:
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    return base64.b64encode(buffer.getvalue()).decode("ascii")


def outline(width: int) -> Image.Image:
    image = Image.new("RGB", SIZE, "white")
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((100, 80, 320, 330), 40, outline="#6366f1", width=width)
    draw.arc((270, 130, 400, 270), -80, 80, fill="#18181b", width=width)
    return image


def filled() -> Image.Image:
    image = Image.new("RGB", SIZE, "white")
    ImageDraw.Draw(image).ellipse((120, 80, 360, 320), fill="#f43f5e")
    return image


def photo() -> Image.Image:
    return Image.linear_gradient("L").resize(SIZE).convert("RGB")


@pytest.mark.parametrize("width", [2, 8, 28])  # thinnest, default and thickest pen
def test_pen_outlines_are_sketches(width):
    assert pipeline._is_outline_sketch(outline(width))


@pytest.mark.parametrize("picture", [filled(), photo(), Image.new("RGB", SIZE, "white")])
def test_filled_drawings_photos_and_blank_pages_are_not(picture):
    assert not pipeline._is_outline_sketch(picture)


@pytest.fixture
def run(monkeypatch):
    """Runs the pipeline with fakes. Returns what each step was given."""
    monkeypatch.setenv("HF_TOKEN", "token")
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("SHADE_SKETCHES", raising=False)
    shaded = "data:image/png;base64," + to_base64(Image.new("RGB", (64, 64), "red"))
    seen = SimpleNamespace(requests=[], mesh=None, reply={"image": shaded, "status": "success"})

    class FakeClient:
        def __init__(self, space, token, **_):
            assert token == "token"

        def predict(self, **inputs):
            seen.requests.append(inputs)
            if isinstance(seen.reply, Exception):
                raise seen.reply
            return seen.reply

    monkeypatch.setattr(pipeline, "Client", FakeClient)

    def generate_mesh(image, remove_background, token):
        seen.mesh = (image.size, remove_background)
        return "Z2xi", False

    monkeypatch.setattr(pipeline, "_generate_mesh", generate_mesh)

    def go(image, prompt="a mug, low poly", remove_background=False):
        request = GenerationRequest(
            image_base64=to_base64(image), prompt=prompt, remove_background=remove_background
        )
        asyncio.run(pipeline.generate_model(request))
        return seen

    go.seen = seen
    return go


def test_a_sketch_is_shaded_before_the_3d_step(run):
    seen = run(outline(8))
    # Our own white backdrop is always removed, or it would become a slab
    assert seen.mesh == ((64, 64), True)
    [request] = seen.requests
    assert "a mug, low poly" in request["prompt"]
    [picture] = json.loads(request["images_b64_json"])
    assert picture.startswith("data:image/png;base64,")


def test_a_sketch_without_a_description_is_still_shaded(run):
    seen = run(outline(8), prompt=None)
    assert "the object in the sketch" in seen.requests[0]["prompt"]


def test_a_picture_goes_straight_to_the_3d_step(run):
    seen = run(filled())
    assert seen.requests == [] and seen.mesh == (SIZE, False)


@pytest.mark.parametrize(
    "reply", [RuntimeError("quota"), {"image": "", "status": "blocked", "message": "no"}]
)
def test_the_sketch_itself_is_used_when_shading_fails(run, reply):
    run.seen.reply = reply
    assert run(outline(8)).mesh == (SIZE, False)


def test_shading_can_be_switched_off(run, monkeypatch):
    monkeypatch.setenv("SHADE_SKETCHES", "false")
    assert run(outline(8)).requests == []


def test_shading_needs_a_token(run, monkeypatch):
    # Without an account there is only enough free GPU time for the 3D step
    monkeypatch.delenv("HF_TOKEN")
    seen = run(outline(8))
    assert seen.requests == [] and seen.mesh == (SIZE, False)
