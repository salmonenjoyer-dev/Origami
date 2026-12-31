import asyncio
import base64
import io
import json
import os
import random
import tempfile
import time
from pathlib import Path
from typing import Any

from dotenv import load_dotenv

_BACKEND_DIR = Path(__file__).resolve().parent.parent
load_dotenv(dotenv_path=_BACKEND_DIR / ".env")

from PIL import Image, ImageChops, ImageFilter
from google import genai
from google.genai import errors as genai_errors
from gradio_client import Client, handle_file

from app.schemas import GenerationRequest, GenerationResponse, PipelineError


# Tried in order, cheapest first. Use exact stable names from
# https://ai.google.dev/gemini-api/docs/models: retired names return 404.
_GEMINI_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-3.8-flash",
    "gemini-3.6-flash",
]
_RETRYABLE_CODES = {429, 500, 503, 504}
_MAX_RETRIES = 3
_BASE_DELAY = 1.5

# Free image editor that turns outline sketches into shaded pictures
_SHADING_SPACE = "prithivMLmods/FireRed-Image-Edit-1.0-Fast"
_SHADING_STEPS = 4

_DEFAULT_HF_SPACES = ["tencent/Hunyuan3D-2.1", "VAST-AI/TripoSG"]
_HF_TIMEOUT_SECONDS = 60  # Spaces can take a while to answer when they wake up
# Served, marked as a preview, when no Space can generate
_FALLBACK_GLBS = [
    Path(__file__).resolve().parent / "sample_model.glb",
    _BACKEND_DIR / "tests" / "output_test.glb",
]
_SEED = 0
_NUM_INFERENCE_STEPS = 50
_GUIDANCE_SCALE = 7.0
_SIMPLIFY = True
_TARGET_FACE_NUM = 100000


def _decode_image(image_base64: str) -> Image.Image:
    try:
        encoded_image = image_base64
        if "," in encoded_image and encoded_image.lstrip().lower().startswith(
            "data:"
        ):
            _, encoded_image = encoded_image.split(",", 1)

        image_bytes = base64.b64decode(encoded_image, validate=True)
        with Image.open(io.BytesIO(image_bytes)) as image:
            return image.convert("RGB")
    except Exception as exc:
        raise PipelineError(f"Invalid image_base64: {exc}") from exc


def _describe_image(
    image: Image.Image, prompt: str | None, api_key: str
) -> str:
    user_prompt = (
        "Identify the main object in this doodle and return only a "
        "concise 3-5 word object label for single-image 3D reconstruction. "
        "Use plain text only: no explanations, sentences, punctuation, "
        "Markdown, or formatting."
    )
    if prompt:
        user_prompt += (
            f"\nIncorporate the intent of this user description into the "
            f"label: {prompt}"
        )

    client = genai.Client(api_key=api_key)
    last_exc: Exception | None = None

    for model in _GEMINI_MODELS:
        for attempt in range(_MAX_RETRIES):
            try:
                response = client.models.generate_content(
                    model=model,
                    contents=[image, user_prompt],
                )
                description = (response.text or "").strip()
                if not description:
                    raise ValueError("Gemini returned an empty description")
                return " ".join(description.split())
            except genai_errors.APIError as exc:
                last_exc = exc
                code = getattr(exc, "code", None)
                msg = str(exc).lower()

                # If quota is exhausted for this model, don't sleep - switch to next model
                if "quota" in msg or "resource_exhausted" in msg:
                    print(f"[gemini] {model} quota exhausted, trying next model...")
                    break

                # Every model shares the key, so a rejected key ends it here
                if code == 401 or "api key" in msg:
                    raise PipelineError(
                        f"Gemini conditioning failed: {exc}"
                    ) from exc

                # Anything else that won't pass on retry (e.g. 404 for a retired
                # model) may only affect this model, so try the next one
                if code not in _RETRYABLE_CODES:
                    print(f"[gemini] {model} returned {code}, trying next model...")
                    break
                if attempt < _MAX_RETRIES - 1:
                    delay = _BASE_DELAY * (2**attempt) + random.uniform(0, 1)
                    print(
                        f"[gemini] {model} returned {code}, retrying in "
                        f"{delay:.1f}s (attempt {attempt + 1}/{_MAX_RETRIES})"
                    )
                    time.sleep(delay)
            except Exception as exc:
                last_exc = exc
                break

    raise PipelineError(
        f"Gemini conditioning failed after retries on all models: {last_exc}"
    ) from last_exc


def _is_outline_sketch(image: Image.Image) -> bool:
    """True for thin lines on a white page, False for photos and filled-in drawings."""
    small = image.convert("RGB")
    small.thumbnail((256, 256))
    red, green, blue = small.split()
    darkest = ImageChops.darker(ImageChops.darker(red, green), blue)
    ink = darkest.point(lambda value: 255 if value < 225 else 0)
    ink_pixels = ink.histogram()[255]
    if not 0 < ink_pixels < 0.5 * ink.width * ink.height:
        return False
    # Thinning removes pen lines and leaves the middle of filled areas. 19 is
    # just wider than the thickest studio pen (28px) at this size.
    solid_pixels = ink.filter(ImageFilter.MinFilter(19)).histogram()[255]
    return solid_pixels < 0.02 * ink_pixels


def _shade_sketch(image: Image.Image, subject: str | None, token: str) -> Image.Image:
    """Turn an outline into a shaded picture with visible volume."""
    # The angled view matters: from a side view the 3D step has to guess the
    # depth, and stretches the shape
    instructions = (
        "Turn this sketch into a photo of a real, solid 3D model of "
        f"{subject or 'the object in the sketch'}, with natural proportions and "
        "depth. Rotate the camera 45 degrees to the side and slightly above, so the "
        "front, side and top of the object are all clearly visible. Keep the "
        "sketch's parts and style. The lines are edges of filled surfaces, not "
        "wires. Matte light grey material, soft even light, the whole object "
        "centred on a plain white background. No outlines, no text, no ground, "
        "no shadow."
    )
    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    picture = "data:image/png;base64," + base64.b64encode(buffer.getvalue()).decode("ascii")

    client = Client(
        _SHADING_SPACE, token=token, httpx_kwargs={"timeout": _HF_TIMEOUT_SECONDS}
    )
    result = client.predict(
        images_b64_json=json.dumps([picture]),
        prompt=instructions,
        seed=_SEED,
        randomize_seed=False,
        guidance_scale=1.0,
        steps=_SHADING_STEPS,
        api_name="/edit_image",
    )
    if not result.get("image"):
        raise ValueError(result.get("message") or "the Space returned no picture")
    return _decode_image(result["image"])


def _find_glb_path(result: Any) -> Path:
    if isinstance(result, (str, os.PathLike)):
        path = Path(result)
        if path.suffix.lower() == ".glb" and path.is_file():
            return path
        raise FileNotFoundError(f"Gradio returned a non-existent GLB path: {path}")

    if isinstance(result, (list, tuple)):
        for item in result:
            try:
                return _find_glb_path(item)
            except FileNotFoundError:
                continue

    if isinstance(result, dict):
        for item in result.values():
            try:
                return _find_glb_path(item)
            except FileNotFoundError:
                continue

    raise FileNotFoundError("Gradio did not return a .glb file")


def _image_result_path(result: Any) -> str:
    """Extract a local file path from a gradio Image output."""
    if isinstance(result, (str, os.PathLike)):
        return str(result)
    if isinstance(result, dict) and result.get("path"):
        return str(result["path"])
    if isinstance(result, (list, tuple)) and result:
        return _image_result_path(result[0])
    raise ValueError(f"Unexpected segmentation result: {result!r}")


def _run_hunyuan(client: Client, image_path: str, remove_background: bool) -> Any:
    return client.predict(
        image=handle_file(image_path),
        seed=_SEED,
        randomize_seed=False,
        check_box_rembg=remove_background,
        api_name="/shape_generation",
    )


def _run_triposg(client: Client, image_path: str, remove_background: bool) -> Any:
    # Ensure session directory exists if required by the Space
    try:
        client.predict(api_name="/start_session")
    except Exception:
        pass

    mesh_input = image_path
    if remove_background:
        try:
            seg_result = client.predict(
                image=handle_file(image_path),
                api_name="/run_segmentation",
            )
            mesh_input = _image_result_path(seg_result)
        except Exception as seg_exc:
            if _is_quota_error(seg_exc):
                raise
            print(
                f"[pipeline] Background segmentation failed ({seg_exc}), "
                "proceeding with original image."
            )

    return client.predict(
        image=handle_file(mesh_input),
        seed=_SEED,
        num_inference_steps=_NUM_INFERENCE_STEPS,
        guidance_scale=_GUIDANCE_SCALE,
        simplify=_SIMPLIFY,
        target_face_num=_TARGET_FACE_NUM,
        api_name="/image_to_3d",
    )


def _is_quota_error(exc: Exception) -> bool:
    return "exceeded your zerogpu" in str(exc).lower()


def _generate_mesh(
    image: Image.Image,
    remove_background: bool,
    token: str | None,
) -> tuple[str, bool]:
    """Return the GLB as base64, and whether it is only the preview mesh."""
    temp_path: str | None = None
    try:
        with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as image_file:
            temp_path = image_file.name
        image.save(temp_path, format="PNG")

        configured_space = (os.getenv("HF_SPACE") or "").strip()
        # dict.fromkeys drops duplicates and keeps the order
        candidate_spaces = dict.fromkeys(
            filter(None, [configured_space, *_DEFAULT_HF_SPACES])
        )

        failures: list[str] = []
        for space in candidate_spaces:
            try:
                print(f"[pipeline] Connecting to HF Space: {space}...")
                client = Client(
                    space,
                    token=token or None,
                    httpx_kwargs={"timeout": _HF_TIMEOUT_SECONDS},
                )
                run = _run_hunyuan if "hunyuan3d" in space.lower() else _run_triposg
                glb_path = _find_glb_path(run(client, temp_path, remove_background))
                return (base64.b64encode(glb_path.read_bytes()).decode("ascii"), False)
            except Exception as exc:
                print(f"[pipeline] Generation failed on space '{space}': {exc}")
                # The quota belongs to the account, so other Spaces would refuse too
                if _is_quota_error(exc):
                    failures = [str(exc)]
                    break
                failures.append(f"{space}: {exc}")

        # If generation failed on all spaces (rate limits, queue exhaustion, or space offline),
        # serve the fallback 3D mesh preview so the user experience is preserved.
        reason = "; ".join(failures)
        for fb in _FALLBACK_GLBS:
            if fb.is_file() and fb.stat().st_size > 0:
                print(
                    f"[pipeline] Upstream 3D spaces unavailable ({reason}). "
                    "Serving fallback 3D mesh preview."
                )
                return (base64.b64encode(fb.read_bytes()).decode("ascii"), True)

        raise PipelineError(f"3D mesh generation failed. {reason}")
    finally:
        if temp_path:
            try:
                os.unlink(temp_path)
            except OSError:
                pass


async def generate_model(request: GenerationRequest) -> GenerationResponse:
    started_at = time.perf_counter()
    image = _decode_image(request.image_base64)

    gemini_api_key = os.getenv("GEMINI_API_KEY")
    description: str
    try:
        if not gemini_api_key:
            raise PipelineError("GEMINI_API_KEY is not configured")
        description = await asyncio.to_thread(
            _describe_image, image, request.prompt, gemini_api_key
        )
    except Exception as exc:
        print(f"[pipeline] Gemini conditioning warning: {exc}, using prompt or fallback.")
        description = request.prompt or "3D model"

    remove_background = request.remove_background
    shading_on = os.getenv("SHADE_SKETCHES", "true").strip().lower() != "false"
    hf_token = os.getenv("HF_TOKEN")
    if hf_token and shading_on and _is_outline_sketch(image):
        try:
            image = await asyncio.to_thread(
                _shade_sketch, image, request.prompt, hf_token
            )
            # The white backdrop is ours, and would become a slab in the mesh
            remove_background = True
        except Exception as exc:
            print(f"[pipeline] Sketch shading failed ({exc}), using the sketch as drawn.")

    try:
        glb_base64, is_preview = await asyncio.to_thread(
            _generate_mesh,
            image,
            remove_background,
            hf_token,
        )
    except PipelineError:
        raise
    except Exception as exc:
        raise PipelineError(str(exc)) from exc

    label_text = (
        f"{description} (HF Quota Reached — Demo Mesh)"
        if is_preview
        else description
    )

    return GenerationResponse(
        status="preview" if is_preview else "success",
        detected_label=label_text,
        glb_base64=glb_base64,
        model_url=None,
        inference_time_seconds=time.perf_counter() - started_at,
        is_preview=is_preview,
    )