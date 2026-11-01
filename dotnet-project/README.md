# OmniAssist .NET Multi-Role Solution

Real-time, undetectable HUD prompter, meeting voice loopback capture, and supervisory whisper coaching system compatible with **Visual Studio 2019** (.NET 5.0 / .NET Core 3.1) and **Visual Studio 2022** (.NET 8/9).

## Prerequisites
1. **Operating System**: Windows 10 Version 2004 (Build 19041+) or Windows 11 (required for `WDA_EXCLUDEFROMCAPTURE`).
2. **Visual Studio**: **Visual Studio 2019** (v16.8+) or **Visual Studio 2022**.
   - Workloads needed: *.NET desktop development* and *ASP.NET and web development*.
   - Target Framework: `net5.0` / `net5.0-windows` (supported natively in VS 2019).

---

## How to Run

### Step 1: Start the Relay Server
```powershell
cd OmniAssist.Server
dotnet run
```
The server will start listening on `http://localhost:5000` (SignalR endpoint: `/assistsocket`).

### Step 2: Start the User Client (Invisible HUD)
```powershell
cd ../OmniAssist.Client
dotnet run
```
- The HUD will appear at the top-right of your screen.
- It will automatically set `WDA_EXCLUDEFROMCAPTURE` so any screen share on Google Meet or AnyDesk will NOT capture the HUD.
- It starts capturing loopback meeting audio and streaming it to the server.
- The UI is read-only (no input field).

### Step 3: Start the Company Member Supervisor Console
```powershell
cd ../OmniAssist.CompanyMember
dotnet run
```
- Monitors the active session.
- Automatically receives meeting voice transcribed from Google Meet.
- Allows typing whispers or sending 1-click tactical advice to the user's HUD.
