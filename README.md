# ShopSpace AI Customer Support Agent (Refund & Return Center)

A fully functional, modern web application featuring an intelligent customer support agent trained to validate and process e-commerce refund requests based on a strict policy document.

This project was built to show a high-fidelity vertical slice containing:
1. **Mock CRM Database**: 15 rich profiles testing standard returns, edge cases, late windows, hygiene exceptions, VIP courtesy clauses, shipping insurance, and fraud detection.
2. **Dynamic Agent Backend**: An Express server running an agent loop (supporting raw function calling on OpenAI or local policy state-machine simulation) that executes tools to check states, process refunds, deny requests, and escalate cases.
3. **Real-time Developer Logs Console**: Server-Sent Events (SSE) log pipeline that streams the agent's inner monologue, thoughts, tool calls, arguments, and outcomes to the admin panel in real-time.
4. **Web Speech API Voice Pipeline**: Real-time browser-based voice interface utilizing native Web Speech APIs (Speech-to-Text via `webkitSpeechRecognition` and Text-to-Speech via `speechSynthesis`) synchronized with a canvas-based animated sine-wave audio visualizer.
5. **Modern Cyber-Glassmorphic UI**: Side-by-side customer portal mockup and developer dashboard built with premium dark styles.

---

## 🛠️ Technology Stack

- **Frontend**: React 19, Vite, JavaScript, HTML5 Canvas, Browser Web Speech API
- **Styling**: Pure vanilla CSS variables, glassmorphic effects, responsive layout grids, custom scrollbars, and keyframe animations.
- **Backend**: Express, Node.js, SSE, OpenAI API
- **Concurrency**: `concurrently` (boots front and back end with a single command)

---

## 📋 Folder Architecture

```
├── server/
│   ├── index.js        # Express backend server (API & SSE streams)
│   ├── crm.js          # 15 detailed customer profiles & order records
│   ├── policy.md       # Strict return policy rules
│   ├── tools.js        # Executable tools for CRM, order inspection, and refunds
│   └── agent.js        # Agent loop (Simulation Mode & OpenAI integration)
├── src/
│   ├── components/
│   │   ├── LogsTerminal.jsx   # Stylized terminal showing reasoning traces
│   │   └── Waveform.jsx       # Canvas animated visualizer for voice STT/TTS
│   ├── App.css         # Component specific styles
│   ├── App.jsx         # Main dual-panel viewport layout
│   ├── index.css       # Core vanilla CSS design system
│   └── main.jsx        # React entry point
├── package.json        # Concurrently script orchestration
└── vite.config.js      # Vite dev server + proxy middleware configuration
```

---

## 🧪 E-Commerce Return Scenarios (15 Customer Profiles)

The backend CRM database computes order dates dynamically relative to "today" to guarantee return window conditions are always correctly checked:

| Customer ID | Customer Name | Target Test Case | Policy Verdict | Action Taken |
|:---|:---|:---|:---|:---|
| **CUST-001** | Sarah Jenkins | Standard return within 30 days | **Eligible** | Refund processed via `processRefund`. |
| **CUST-002** | Marcus Chen | Late return postmarked between 30-45 days | **Store Credit Only** | Offers store credit per Section 2 of policy. |
| **CUST-003** | Elena Rostova | Late return postmarked >45 days | **Denied** | Denied automatically via `denyRefund`. |
| **CUST-004** | David Kim | VIP late return (LTV > $1000, low returns) | **Courtesy Exception** | Full refund processed under Section 7 (VIP). |
| **CUST-005** | Aisha Rahman | Final Sale Clearance Item | **Denied** | Denied automatically per Section 4 exclusions. |
| **CUST-006** | Bradley Cooper | High Refund Rate (50% returns, 5 refunds) | **Escalated** | Denied automatic refund & logs `escalateToHuman`. |
| **CUST-007** | Chloe Miller | Package lost in transit (>10 days delay) | **Eligible** | Full refund processed under Section 5. |
| **CUST-008** | James Wilson | Porch theft (Delivered status, No Insurance) | **Denied** | Denied (Section 5: porch theft not covered without insurance). |
| **CUST-009** | Sophia Martinez | Porch theft (Delivered status, Insured) | **Eligible** | Approved (Section 5: porch theft covered with insurance). |
| **CUST-010** | Lucas Petit | Intimate Apparel (Hygiene Item) | **Denied** | Denied under Section 4 (personal/intimate wear). |
| **CUST-011** | Zara Al-Jamil | Opened Electronics | **Denied** | Denied under Section 3 (electronics must be unopened). |
| **CUST-012** | Liam O'Connor | Defective Electronics | **Eligible** | Approved under Section 3 (90-day defect coverage). |
| **CUST-013** | Emma Watson | Cancel order prior to shipping | **Eligible** | Order canceled and fully refunded. |
| **CUST-014** | Noah Alvarez | Returned item, carrier scan missing | **Hold** | Held until carrier registers tracking scan (Section 1). |
| **CUST-015** | Mia Tanaka | Promo return (Keep free item, return primary) | **Deducted** | Offers partial refund (deducts promo item value). |

---

## 🚀 How to Run Locally

### 1. Prerequisite
Ensure you have Node.js (v18+) and npm installed.

### 2. Installation
Install all dependencies:
```bash
npm install
```

### 3. Start Development Servers
Run the development environment. This boots the Express API backend on port `3001` and the React Vite dev server on port `5173` concurrently:
```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🤖 Dynamic Dual-Execution Mode

1. **Simulated Agent Mode (Default)**:
   Runs automatically out-of-the-box. Uses a local rule engine that resolves dependencies, mocks thinking pauses, triggers tools, and fires real-time updates through the SSE `/api/logs` channel. This ensures immediate demo capability with zero configuration!
2. **Real LLM Mode**:
   Open the **Settings Tab** on the admin panel, input an **OpenAI API Key**, and click Save. The backend will automatically transition to executing a full function-calling tool loop with the LLM (using `gpt-4o-mini`).

---

## 🎙️ Web Speech API Voice Features

- Click the **Microphone Icon** next to the chat bar to grant microphone permissions and start speaking.
- The web application uses the browser's native speech recognition engine (`webkitSpeechRecognition`) to transcribe your words in real time.
- Once you stop speaking, the transcription is sent to the refund agent backend. When the agent replies, the browser synthesizes a natural voice (`speechSynthesis`) to speak the response.
- The canvas visualizes the amplitude waveforms dynamically: **blue/green** for active listening and **violet/magenta** for the agent's voice response.
