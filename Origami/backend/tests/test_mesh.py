"""3D generation: which Space is asked, how it is asked, and what is reported when it fails."""

from pathlib import Path
from types import SimpleNamespace

import pytest
from PIL import Image

from app import pipeline
from app.schemas import PipelineError

HUNYUAN = "tencent/Hunyuan3D-2.1"
TRIPOSG = "VAST-AI/TripoSG"
QUOTA = "You have exceeded your ZeroGPU quota (90s requested vs. 22s left). Try again in 23:49:22."


@pytest.fixture
def spaces(monkeypatch, tmp_path):
    """Replaces the Gradio client. `replies` maps (space, endpoint) to a result or an error."""
    glb = tmp_path / "mesh.glb"
    glb.write_bytes(b"glb")
    calls: list[tuple[str, str, dict]] = []
    replies: dict[tuple[str, str], object] = {}

    class FakeClient:
        def __init__(self, space, **_):
            self.space = space

        def predict(self, api_name, **inputs):
            calls.append((self.space, api_name, inputs))
            reply = replies.get((self.space, api_name))
            if isinstance(reply, Exception):
                raise reply
            return reply

    monkeypatch.setattr(pipeline, "Client", FakeClient)
    monkeypatch.setattr(pipeline, "handle_file", lambda path: path)
    monkeypatch.setattr(pipeline, "_FALLBACK_GLBS", [])
    monkeypatch.delenv("HF_SPACE", raising=False)
    return SimpleNamespace(glb=str(glb), calls=calls, replies=replies)


def generate(remove_background: bool = True):
    return pipeline._generate_mesh(Image.new("RGB", (8, 8)), remove_background, None)


@pytest.mark.parametrize("remove_background", [True, False])
def test_hunyuan_is_asked_first_and_removes_the_background_itself(spaces, remove_background):
    # The Space wraps its file in a Gradio "update" and returns more after it.
    spaces.replies[HUNYUAN, "/shape_generation"] = ({"value": spaces.glb, "__type__": "update"}, "<div>", {}, 0)
    assert generate(remove_background) == ("Z2xi", False)
    [(space, endpoint, inputs)] = spaces.calls
    assert (space, endpoint) == (HUNYUAN, "/shape_generation")
    assert inputs["check_box_rembg"] is remove_background


def test_falls_back_to_triposg_with_its_own_inputs(spaces):
    spaces.replies[HUNYUAN, "/shape_generation"] = RuntimeError("down")
    spaces.replies[TRIPOSG, "/run_segmentation"] = "cut-out.png"
    spaces.replies[TRIPOSG, "/image_to_3d"] = spaces.glb
    assert generate() == ("Z2xi", False)
    space, endpoint, inputs = spaces.calls[-1]
    assert (space, endpoint) == (TRIPOSG, "/image_to_3d")
    assert inputs["image"] == "cut-out.png"


def test_configured_space_goes_first(spaces, monkeypatch):
    monkeypatch.setenv("HF_SPACE", TRIPOSG)
    spaces.replies[TRIPOSG, "/image_to_3d"] = spaces.glb
    generate(remove_background=False)
    assert {space for space, *_ in spaces.calls} == {TRIPOSG}


def test_used_up_quota_is_reported_and_no_other_space_is_tried(spaces):
    spaces.replies[HUNYUAN, "/shape_generation"] = RuntimeError(QUOTA)
    with pytest.raises(PipelineError, match="Try again in 23:49:22"):
        generate()
    assert {space for space, *_ in spaces.calls} == {HUNYUAN}


def test_used_up_quota_still_serves_the_preview_mesh(spaces, monkeypatch):
    monkeypatch.setattr(pipeline, "_FALLBACK_GLBS", [Path(spaces.glb)])
    spaces.replies[HUNYUAN, "/shape_generation"] = RuntimeError(QUOTA)
    assert generate() == ("Z2xi", True)


def test_every_failure_is_named_when_all_spaces_fail(spaces):
    spaces.replies[HUNYUAN, "/shape_generation"] = RuntimeError("asleep")
    spaces.replies[TRIPOSG, "/image_to_3d"] = RuntimeError("broken")
    with pytest.raises(PipelineError) as failure:
        generate()
    assert "asleep" in str(failure.value) and "broken" in str(failure.value)
