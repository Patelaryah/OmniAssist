using System;
using System.Collections.Concurrent;
using System.Threading.Tasks;
using Microsoft.AspNetCore.SignalR;
using OmniAssist.Server.Models;

namespace OmniAssist.Server.Hubs
{
    public class AssistHub : Hub
    {
        // Thread-safe dictionary storing active connections
        private static readonly ConcurrentDictionary<string, UserSession> Sessions = new();

        public override async Task OnConnectedAsync()
        {
            await base.OnConnectedAsync();
        }

        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            if (Sessions.TryRemove(Context.ConnectionId, out var session))
            {
                // Notify admin of disconnection
                await Clients.Group("admin").SendAsync("OnAuditActivity", new
                {
                    Timestamp = DateTime.UtcNow.ToString("o"),
                    Actor = session.Name,
                    Role = session.Role,
                    Action = "Client Disconnected",
                    Details = $"Connection {Context.ConnectionId} severed"
                });
            }
            await base.OnDisconnectedAsync(exception);
        }

        // 1. Role Registration (admin, company_member, user)
        public async Task RegisterRole(string role, string name)
        {
            var session = new UserSession
            {
                ConnectionId = Context.ConnectionId,
                Role = role.ToLowerInvariant(),
                Name = name,
                ConnectedAt = DateTime.UtcNow
            };

            Sessions[Context.ConnectionId] = session;
            Context.Items["Role"] = session.Role;
            Context.Items["Name"] = session.Name;

            await Groups.AddToGroupAsync(Context.ConnectionId, session.Role);

            // Audit log sent to Admin
            await Clients.Group("admin").SendAsync("OnAuditActivity", new
            {
                Timestamp = DateTime.UtcNow.ToString("o"),
                Actor = session.Name,
                Role = session.Role,
                Action = "Role Registered",
                Details = $"User joined with authority: {session.Role}"
            });
        }

        // 2. Company Member sends whisper prompt to User HUD
        // (User strictly cannot write - enforced by role check)
        public async Task SendWhisper(string targetUserConnectionId, string message, string priority)
        {
            var senderRole = Context.Items["Role"] as string;
            if (senderRole != "company_member" && senderRole != "admin")
            {
                throw new HubException("Unauthorized: Only Company Members or Admins can send prompts.");
            }

            var senderName = Context.Items["Name"] as string ?? "Supervisor";

            // If target is specified send to them, otherwise broadcast to all users
            if (!string.IsNullOrEmpty(targetUserConnectionId))
            {
                await Clients.Client(targetUserConnectionId).SendAsync("ReceiveWhisper", senderName, message, priority, DateTime.Now.ToString("hh:mm tt"));
            }
            else
            {
                await Clients.Group("user").SendAsync("ReceiveWhisper", senderName, message, priority, DateTime.Now.ToString("hh:mm tt"));
            }

            // Log event for Admin
            await Clients.Group("admin").SendAsync("OnAuditActivity", new
            {
                Timestamp = DateTime.UtcNow.ToString("o"),
                Actor = senderName,
                Role = senderRole,
                Action = "Whisper Dispatched",
                Details = message
            });
        }

        // 3. User automatically relays meeting voice audio or speech transcript to Company Member
        public async Task SendMeetingVoiceTranscript(string transcriptText, string speaker)
        {
            var senderName = Context.Items["Name"] as string ?? "User Agent";

            // Relay directly into Company Member chat feed
            await Clients.Group("company_member").SendAsync("OnMeetingVoiceReceived", new
            {
                Speaker = speaker,
                SpeakerName = speaker == "client" ? "Customer (Meet Call)" : senderName,
                Text = transcriptText,
                Timestamp = DateTime.Now.ToString("hh:mm tt")
            });

            // Also mirror to Admin audit feed
            await Clients.Group("admin").SendAsync("OnMeetingVoiceAudit", new
            {
                User = senderName,
                Speaker = speaker,
                Text = transcriptText
            });
        }

        // 4. User streams desktop screen frame to Company Member
        public async Task BroadcastScreenFrame(byte[] jpegFrame)
        {
            var senderRole = Context.Items["Role"] as string;
            if (senderRole != "user") return;

            // Transmit to Company Members watching the user
            await Clients.Group("company_member").SendAsync("OnScreenFrameReceived", Context.ConnectionId, jpegFrame);
        }

        // 5. Admin Authority: Terminate Session
        public async Task AdminTerminateSession(string targetConnectionId)
        {
            var senderRole = Context.Items["Role"] as string;
            if (senderRole != "admin")
            {
                throw new HubException("Unauthorized: Requires Admin Role.");
            }

            await Clients.Client(targetConnectionId).SendAsync("OnSessionForceTerminated", "Administrator terminated this session.");
            
            await Clients.Group("admin").SendAsync("OnAuditActivity", new
            {
                Timestamp = DateTime.UtcNow.ToString("o"),
                Actor = Context.Items["Name"] as string ?? "Admin",
                Role = "admin",
                Action = "Session Force Terminated",
                Details = $"Terminated connection {targetConnectionId}"
            });
        }
    }
}
