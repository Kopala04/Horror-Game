# NO, I'M NOT A HUMAN

A browser-based **psychological horror interview simulator** inspired by analog horror, FNAF-style UI tension, and adaptive narrative systems.

The system observes your answers, adapts its questioning strategy, escalates audiovisual effects over time, and reaches a conclusion after approximately **5 minutes**.

> “The system does not judge.  
> It categorizes.”

---

## 🎮 Features

### 🧠 Adaptive Question Bank
- Large JSON-based question system
- Questions selected dynamically based on:
  - Fear categories (surveillance, death, uncanny, etc.)
  - Contradictions in answers
  - Session progression (time-based escalation)
- Supports template variables (e.g. `{name}`)

### ⏱️ Time-Based Escalation
- Visual distortion, shake, blur, and noise increase over time
- Audio intensity escalates per minute
- Final determination after ~5 minutes

### 🎧 Audio System
- Web Audio API graph with:
  - Ambient looping background
  - Contextual stingers (pressure, contradiction, reveal)
  - Ducking & gain control
- Fully optional / browser-safe

### 🖥️ UI / UX
- FNAF-inspired main menu
- Modals for:
  - Briefing
  - Settings
  - Name input (with validation)
  - Credits / Support
- Typewriter dialogue
- Keyboard + mouse support

### 🧩 Personalization
- User name is injected into:
  - Questions
  - Answers
  - Final verification text
- Name validation and sanitization included

---

## 🗂️ Project Structure


project/
├── index.html
├── styles.css
├── app.js
├── assets/
│ └── story/
│ └── questions.json
├── audio/
│ ├── horror_ambient.mp3
│ ├── glitch_sound.wav
│ ├── stinger_hit_01.wav
│ ├── stinger_whisper_01.wav
│ └── breath_low.wav
└── README.md


---

## ▶️ How to Run (IMPORTANT)

### ❌ Do NOT open `index.html` directly
Modern browsers block `fetch()` from local files.

### ✅ Correct way (recommended)

#### Option 1: Python (simplest)
```bash
cd project
python -m http.server 8000

Then Open: 
http://localhost:8000

The reason I use python -m http.server 8000 : fetch("./assets/story/questions.json")

⚙️ Configuration
Adjust Effects

In Settings:

Audio on/off

Master volume

Effects intensity

Reduce motion (accessibility)

Modify Questions

Edit:

assets/story/questions.json


Each question supports:

{
  "id": "unique_id",
  "tier": 3,
  "group": "broad | late | final",
  "tags": ["death", "surveillance"],
  "text": "QUESTION TEXT",
  "choices": [
    {
      "text": "Answer",
      "tags": { "death": 2 },
      "claims": { "some_fact": true },
      "beat": "pressure"
    }
  ]
}

🧪 Tech Stack

HTML5

CSS3 (custom animations, filters)

Vanilla JavaScript

Web Audio API

JSON-driven narrative system

No frameworks. No dependencies.

🧠 Inspiration

Analog horror

Psychological profiling systems

FNAF-style minimal UI tension

Interactive fiction & adaptive narratives

License

Made By: Aleksandre/Sandro
Audio isn't mine , all of them are achieved from freesound.org free sounds.

