using System;
using System.Threading.Tasks;
using Microsoft.AspNet.SignalR;
using Microsoft.AspNet.SignalR.Hubs;

namespace OmniAssist.Server
{
    [HubName("AssistHub")]
    public class AssistHub : Hub
    {
        // 1. Role registration (admin, company_member, user)
        public async Task RegisterRole(string role, string name)
        {
            await Groups.Add(Context.ConnectionId, role.ToLowerInvariant());

            // Notify Admin of connection
            Clients.Group("admin").onAuditActivity(new
            {
                Timestamp = DateTime.Now.ToString("T"),
                Actor = name,
                Role = role,
                Action = "Role Registered",
                Details = "Connected to relay channel"
            });
        }

        // 2. Company Member sends whisper prompt to User HUD
        // (User strictly cannot write back)
        public void SendWhisper(string targetConnectionId, string message, string priority)
        {
            string timestamp = DateTime.Now.ToString("hh:mm tt");
            
            // Broadcast to User Prompter HUD
            if (!string.IsNullOrEmpty(targetConnectionId))
            {
                Clients.Client(targetConnectionId).receiveWhisper("Supervisor", message, priority, timestamp);
            }
            else
            {
                Clients.Group("user").receiveWhisper("Supervisor", message, priority, timestamp);
            }

            // Log for admin
            Clients.Group("admin").onAuditActivity(new
            {
                Timestamp = timestamp,
                Actor = "Supervisor",
                Role = "company_member",
                Action = "Whisper Dispatched",
                Details = message
            });
        }

        // 3. User automatically relays meeting voice audio or speech transcript to Company Member
        public void SendMeetingVoiceTranscript(string transcriptText, string speaker)
        {
            Clients.Group("company_member").onMeetingVoiceReceived(new
            {
                Speaker = speaker,
                SpeakerName = speaker == "client" ? "Customer (Meet Call)" : "Alex Vance (Agent)",
                Text = transcriptText,
                Timestamp = DateTime.Now.ToString("hh:mm tt")
            });
        }

        // 4. User streams desktop screen frame to Company Member
        public void BroadcastScreenFrame(byte[] jpegFrame)
        {
            Clients.Group("company_member").onScreenFrameReceived(Context.ConnectionId, jpegFrame);
        }

        // 5. Company Member writes/types directly into User's PC
        public void SendRemoteInput(string text, string targetApp)
        {
            string timestamp = DateTime.Now.ToString("hh:mm tt");

            // Broadcast to User Client which executes Win32 SendKeys into active window
            Clients.Group("user").onRemoteInputReceived(text, targetApp);

            // Audit log for Admin and recorded sessions
            Clients.Group("admin").onAuditActivity(new
            {
                Timestamp = timestamp,
                Actor = "Supervisor",
                Role = "company_member",
                Action = "Remote Write Injected",
                Details = string.Format("Typed into user PC [{0}]: \"{1}\"", targetApp, text)
            });
        }

        // 6. Company Member moves mouse cursor on User's PC (if mouse control is enabled)
        public void SendMouseMove(double normX, double normY)
        {
            Clients.Group("user").onMouseMoveReceived(normX, normY);
        }

        // 7. Company Member clicks mouse on User's PC
        public void SendMouseClick(string button, double normX, double normY)
        {
            Clients.Group("user").onMouseClickReceived(button, normX, normY);
        }

        // 8. Company Member scrolls mouse wheel on User's PC
        public void SendMouseScroll(int deltaY)
        {
            Clients.Group("user").onMouseScrollReceived(deltaY);
        }

        // 9. Enable or Disable Remote Mouse Control
        public void SetRemoteMouseState(bool enabled)
        {
            Clients.Group("user").onRemoteMouseStateChanged(enabled);
            Clients.Group("admin").onAuditActivity(new
            {
                Timestamp = DateTime.Now.ToString("hh:mm tt"),
                Actor = "Supervisor",
                Role = "company_member",
                Action = "Remote Mouse Toggle",
                Details = enabled ? "Supervisor ENABLED hardware mouse control" : "Supervisor DISABLED hardware mouse control"
            });
        }
    }
}
