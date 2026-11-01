# OmniAssist .NET Enterprise Multi-Role Solution

Real-time, undetectable HUD prompter, live desktop screen mirror, meeting voice loopback capture, and supervisory whisper coaching system built for **Visual Studio 2019 & 2022** (.NET Framework 4.8).

## Complete Solution Applications

### 1. `OmniAssist.Server` (Port 5000)
- Self-hosted SignalR relay bridge connecting all roles.
- Broadcasts screen frames, speech transcripts, whispers, and audit trails.

### 2. `OmniAssist.Client` (The Presenter / User HUD)
- Floating transparent teleprompter HUD.
- **`WDA_EXCLUDEFROMCAPTURE`**: Invisible when sharing screen on Google Meet, Zoom, or AnyDesk.
- **`WS_EX_TOOLWINDOW`**: Hidden from Windows Taskbar and Alt+Tab switcher.
- **WASAPI Audio Loopback**: Intercepts meeting speaker output without microphone feedback.
- Strictly **Read-Only**: No typing box; prompts appear automatically so the presenter stays focused.

### 3. `OmniAssist.CompanyMember` (The Supervisor Coaching GUI)
- **Live Desktop Screen Mirror**: Displays the presenter's screen in real-time (~20KB/frame at 3 FPS).
- **Meeting Voice Dialogue Feed**: Displays live transcribed customer questions from Google Meet.
- **Tactical Presets & Custom Whispers**: 1-click coaching chips (`+ Highlight SOC2`, `+ 15% Annual Discount`, `+ EU Data Residency`) and priority dispatching (`Normal`, `Highlight`, `Urgent`).

### 4. `OmniAssist.Admin` (Enterprise Governance & Audit Hub GUI)
- **Live Session Management**: Real-time view of active calls with 1-click **Force Terminate Session**.
- **Global Emergency Broadcast**: Instantly beam compliance alerts to all agent HUDs simultaneously.
- **Immutable Audit Trail Ledger**: Timestamped log of role logins, whispers sent, and security verifications.

---

## How to Run in Visual Studio 2019

1. Open `dotnet-project\OmniAssist.sln`.
2. Press `Ctrl + Shift + B` to build all projects.
3. In Solution Explorer, right-click to launch:
   - **`OmniAssist.Server`** ➔ Start new instance
   - **`OmniAssist.Client`** ➔ Start new instance (launches the floating stealth HUD)
   - **`OmniAssist.CompanyMember`** ➔ Start new instance (launches the supervisor GUI with screen mirror)
   - **`OmniAssist.Admin`** ➔ Start new instance (launches the governance & audit hub)
