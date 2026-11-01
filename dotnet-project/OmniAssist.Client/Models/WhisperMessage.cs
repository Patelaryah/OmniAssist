namespace OmniAssist.Client.Models
{
    public class WhisperMessage
    {
        public string SenderName { get; set; } = string.Empty;
        public string Content { get; set; } = string.Empty;
        public string Priority { get; set; } = "normal"; // "normal", "urgent", "highlight"
        public string Timestamp { get; set; } = string.Empty;
    }
}
