"""
server.py
---------
PromptForge – Flask backend.
Serves the static frontend and exposes the Gemini optimization API.

Run with:
    python server.py
Then open http://localhost:5000
"""

from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import os
import traceback

from optimizer import init_gemini, optimize_prompt, CATEGORY_CONTEXT

# ---------------------------------------------------------------------------
# App setup
# ---------------------------------------------------------------------------

app = Flask(__name__, static_folder="static")
CORS(app)

# Initialise the Gemini model once at startup
_model = None

def get_model():
    global _model
    if _model is None:
        _model = init_gemini()
    return _model


# ---------------------------------------------------------------------------
# Static file serving
# ---------------------------------------------------------------------------

@app.route("/")
def index():
    return send_from_directory("static", "index.html")

@app.route("/<path:path>")
def static_files(path):
    return send_from_directory("static", path)


# ---------------------------------------------------------------------------
# API — health check
# ---------------------------------------------------------------------------

@app.route("/api/health", methods=["GET"])
def health():
    try:
        model = get_model()
        api_key_loaded = model is not None
    except Exception:
        api_key_loaded = False

    return jsonify({
        "status": "ok",
        "api_key_loaded": api_key_loaded,
    })


# ---------------------------------------------------------------------------
# API — categories
# ---------------------------------------------------------------------------

@app.route("/api/categories", methods=["GET"])
def categories():
    return jsonify(list(CATEGORY_CONTEXT.keys()))


# ---------------------------------------------------------------------------
# API — optimize prompt
# ---------------------------------------------------------------------------

@app.route("/api/optimize", methods=["POST"])
def optimize():
    try:
        model = get_model()
    except ValueError as exc:
        return jsonify({
            "error": "GEMINI_API_KEY is not configured. "
                     "Please add it in your Railway dashboard 'Variables' tab."
        }), 503

    data = request.get_json(silent=True) or {}
    prompt   = (data.get("prompt") or "").strip()
    category = (data.get("category") or "General").strip()

    if not prompt:
        return jsonify({"error": "prompt is required"}), 400
    if len(prompt) < 5:
        return jsonify({"error": "Prompt is too short. Please add more detail."}), 400
    if category not in CATEGORY_CONTEXT:
        category = "General"

    try:
        result = optimize_prompt(prompt, category, model)
        return jsonify(result)

    except RuntimeError as exc:
        return jsonify({"error": str(exc)}), 502
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 422
    except Exception as exc:
        traceback.print_exc()
        return jsonify({"error": f"Unexpected server error: {exc}"}), 500


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    host = "0.0.0.0"
    port = int(os.getenv("PORT", 5000))
    # Enable debug mode locally, disable in production (Railway/cloud)
    is_prod = "PORT" in os.environ and os.getenv("PORT") != "5000"
    debug = not is_prod
    
    print(f"\n  >> PromptForge running -> http://{host}:{port}\n")
    app.run(host=host, port=port, debug=debug)
