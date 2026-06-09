# 🚀 PromptForge — AI Prompt Optimizer

> **Transform raw, basic prompts into precision-engineered, high-performance instructions — powered by Google Gemini.**

PromptForge is a professional, portfolio-grade web application that leverages advanced prompt engineering principles to score, analyze, and optimize your prompts. It is built as a lightweight, performant standalone website with a **Python/Flask** backend and a premium, responsive **Vanilla HTML/CSS/JS** glassmorphic frontend.

---

## ✨ Features

| Feature | Details |
|---|---|
| **Prompt Optimization** | Rewrites your prompt based on 7 core prompt-engineering principles |
| **Quality Score & Badge** | Generates a 0–100 quality rating shown in an animated SVG gauge |
| **Improvement Analysis** | Explains exactly why the original prompt was weak |
| **Level-Up Suggestions** | Gives actionable tips to help improve your prompt writing skills |
| **Side-by-Side Comparison** | Compares original and optimized prompts side-by-side |
| **Optimization History** | Saves your session's last 10 runs in LocalStorage for quick access |
| **Export Options** | One-click copy to clipboard or direct `.txt` download |
| **Word Count Guardrails** | Keeps optimized output concise, capping it to a max of 130% of the input word count |
| **7 Context Categories** | Tailor prompts for General, Content Writing, Marketing, Coding, Research, Business, or Social Media |
| **API Health Indicator** | Live visual indicator showing if your Google Gemini API key is configured |
| **Premium Dark UI** | Modern glassmorphism layout with smooth CSS gradients, custom micro-animations, and full responsive support |

---

## 🛠️ Tech Stack

- **Backend**: Python 3.10+, Flask, Flask-CORS
- **AI Core**: Google Gemini API (`gemini-2.5-flash` model via the `google-generativeai` SDK)
- **Frontend**: Vanilla HTML5, CSS3 (Custom variables, Keyframe animations, Flexbox/Grid), Modern JS (ES6+, Fetch API, LocalStorage)
- **Environment**: `python-dotenv` for secure environment variable loading

---

## 📁 Project Structure

```
ai_prompt_optimizer/
│
├── server.py           # Flask server (API endpoints & static file serving)
├── optimizer.py        # Gemini API client, system prompt builder, output parser
├── requirements.txt    # Python dependencies
├── .env                # Local environment variables (ignored by Git)
├── .env.example        # Template configuration for environment variables
├── .gitignore          # Git exclusion rules
├── README.md           # This file
│
└── static/             # Static web assets served by Flask
    ├── index.html      # Main application page
    ├── css/
    │   └── style.css   # Premium dark CSS styles (variables, gauge, layout)
    └── js/
        └── app.js      # Frontend controller (fetch calls, animations, state)
```

---

## ⚙️ Setup & Installation

### 1. Clone or Download the Project
```bash
git clone https://github.com/yourusername/ai-prompt-optimizer.git
cd ai-prompt-optimizer
```

### 2. Set Up a Virtual Environment (Recommended)
```bash
# Windows
python -m venv venv
venv\Scripts\activate

# macOS / Linux
python3 -m venv venv
source venv/bin/activate
```

### 3. Install Dependencies
```bash
python -m pip install -r requirements.txt
```

---

## 🔑 Environment Configuration

### Get your free Gemini API key
1. Go to [Google AI Studio](https://aistudio.google.com/)
2. Log in with your Google account
3. Click **"Create API key"** and copy the generated key

### Configure the `.env` file
1. Create a `.env` file in the project root:
   ```bash
   copy .env.example .env
   ```
2. Open `.env` and add your key:
   ```env
   GEMINI_API_KEY=your_actual_gemini_api_key_here
   ```

*Note: The `.env` file is automatically ignored by Git inside `.gitignore` to prevent leaking your key.*

---

## ▶️ Running Locally

Start the Flask development server:
```bash
python server.py
```

Open your web browser and navigate to:
**[http://localhost:5000](http://localhost:5000)**

---

## 🔬 How It Works

```
[ User Input Prompt ]
         │
         ▼
[ Choose Category & Send ]
         │
         ▼
[ Flask Endpoint (/api/optimize) ] ── (Verifies API key status)
         │
         ▼
[ System Prompt Construction ] ── (Applies 7 engineering principles & 130% word limit)
         │
         ▼
[ Gemini API (gemini-2.5-flash) ]
         │
         ▼
[ JSON Response Parser ]
         │
         ▼
[ Interactive UI Dashboard ] ── (Draws SVG score gauge, renders Tabbed results, populates history)
```

---

## 📄 License

MIT License — free for modification and distribution.
