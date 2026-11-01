using System;

namespace OmniAssist.Server.Models
{
    public class UserSession
    {
        public string ConnectionId { get; set; } = string.Empty;
        public string Role { get; set; } = string.Empty; // "admin", "company_member", "user"
        public string Name { get; set; } = string.Empty;
        public DateTime ConnectedAt { get; set; } = DateTime.UtcNow;
        public bool IsScreenSharing { get; set; } = false;
        public bool IsAudioRelaying { get; set; } = false;
    }
}
