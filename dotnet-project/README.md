# OmniAssist .NET Enterprise Multi-Role Solution

Real-time, undetectable HUD prompter, live desktop screen mirror, meeting voice loopback capture, remote write access, full session recording vault, and supervisory whisper coaching system built for **Visual Studio 2019 & 2022** (.NET Framework 4.8).

---

## What Was Fixed (Visual Studio 2019 Build & Runtime)

1. **`OmniAssist.Admin.exe is missing` / XAML Line 4 Entity Bug**:
   - The XML parser in Visual Studio failed because the window title had a raw `&` character (`Administration & Governance Hub`).
   - Replaced with the valid XML entity `&amp;` in both `OmniAssist.Admin/MainWindow.xaml` and `NetFramework48/OmniAssist.Admin.Net48/MainWindow.xaml`.
   - Now compiles with 0 errors and generates `OmniAssist.Admin.exe` cleanly.

2. **SignalR Reconnection Crash (`System.InvalidOperationException`)**:
   - High-resolution unthrottled frames (115KB) were overwhelming the WebSocket during reconnects.
   - Fixed by downscaling frames to 960px width (~20KB JPEG at 3 FPS), wrapping network invocations in concurrency locks (`_isSendingFrame`), and adding `try-catch` handlers.

3. **Continuous Audio Transcripts Spam**:
   - Added speech energy RMS threshold (`HasSpeechEnergy()`) and a 5-second debounce so background silence or room hum does not spam the supervisor console.

---

## Key Features Added

### 1. Remote Full PC Control (Mouse & Keyboard Remote Desktop)
- **Dedicated Enable / Disable Mouse Button**:
  - The Company Member GUI contains a dedicated toggle button: **`🖱️ Enable Remote Mouse` / `🖱️ Remote Mouse: ENABLED`**.
  - **When Disabled (Default)**: View-only mode. Cursor movements over the screen mirror do not touch or move the user's mouse.
  - **When Enabled**:
    - Moving cursor over the screen mirror translates normalized `(X, Y)` coordinates and moves the user's real hardware mouse via Win32 `SetCursorPos`.
    - Clicking on the mirror triggers real mouse clicks (`Left Click`, `Right Click`, `Double Click`) on the user's PC via Win32 `mouse_event`.
    - Mouse wheel scrolling scrolls active windows on the user's PC.
- **Remote Keyboard & Hotkeys**:
  - Click **"⌨️ Type on User PC"** or system hotkeys (`Ctrl+C`, `Ctrl+V`, `Ctrl+A`, `Win+R`, `Win+D`, `Alt+Tab`, `Enter`) to inject keystrokes directly into foreground applications via `SendInput` / `SendKeys`.
- **Admin Governance**:
  - Admin has master toggles to Grant/Revoke both remote write and mouse control at any time.

### 2. Full Session Recording & Compliance Vault
- **Complete Session Archiving**:
  - Full session history is recorded including:
    - High-fidelity synchronized speech transcripts from Google Meet / Zoom.
    - All supervisory whispers beamed to the HUD teleprompter.
    - All remote write keystrokes injected into the user's desktop.
    - Session duration, audio channels, and cryptographic SHA-256 seal.
- **Admin Inspection & Replay**:
  - Dedicated **"Full Session Recording Vault"** view in the Admin Console.
  - "Inspect & Replay" modal allows reviewing the synchronized transcripts, whispers, and remote typing events.
  - 1-click **Export JSON** to export tamper-proof compliance packages for SOC2 audits.

---

## Complete Solution Architecture

### 1. `OmniAssist.Server` (Port 5000)
- Self-hosted SignalR relay bridge connecting all roles.
- Relays screen frames, speech transcripts, coaching whispers, and remote write keystrokes.

### 2. `OmniAssist.Client` (The Presenter / User HUD)
- Floating transparent teleprompter HUD.
- **`WDA_EXCLUDEFROMCAPTURE`**: Invisible when sharing screen on Google Meet, Zoom, or AnyDesk.
- **`WS_EX_TOOLWINDOW`**: Hidden from Windows Taskbar and Alt+Tab switcher.
- **WASAPI Audio Loopback**: Intercepts meeting speaker output without microphone feedback.
- **Win32 `SendKeys` Listener**: Receives remote write commands from supervisor when authorized.

### 3. `OmniAssist.CompanyMember` (The Supervisor Coaching GUI)
- **Live Desktop Screen Mirror**: Displays the presenter's screen in real-time (~20KB/frame at 3 FPS).
- **Meeting Voice Dialogue Feed**: Displays live transcribed customer questions from Google Meet.
- **Tactical Presets & Whispers**: 1-click coaching chips (`+ Highlight SOC2`, `+ 15% Annual Discount`, `+ EU Data Residency`).
- **Remote Keystroke Injection**: Type directly into user PC via `⌨️ Type into User PC`.

### 4. `OmniAssist.Admin` (Enterprise Governance & Compliance Vault GUI)
- **Session Recordings Vault**: Access, review, and replay full recorded sessions with cryptographic integrity seals.
- **Remote Write Permission Switch**: Grant or revoke supervisor typing permissions.
- **Live Emergency Terminate**: Instantly kill unauthorized sessions.
- **Immutable Audit Trail Ledger**: Timestamped logs of every action, login, and remote write event.

---

## How to Run in Visual Studio 2019 / 2022

1. Open `dotnet-project\OmniAssist.sln` (or `NetFramework48\OmniAssist.Net48.sln`).
2. Press `Ctrl + Shift + B` to build all projects (build succeeds with 0 errors).
3. In Solution Explorer, right-click and start:
   - **`OmniAssist.Server`** ➔ Start new instance
   - **`OmniAssist.Client`** ➔ Start new instance (floating stealth HUD)
   - **`OmniAssist.CompanyMember`** ➔ Start new instance (supervisor screen mirror & remote typing)
   - **`OmniAssist.Admin`** ➔ Start new instance (recordings vault & governance hub)
