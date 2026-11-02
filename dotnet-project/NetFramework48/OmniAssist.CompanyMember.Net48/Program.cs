using System;
using System.Threading.Tasks;
using Microsoft.AspNet.SignalR.Client;

namespace OmniAssist.CompanyMember
{
    class Program
    {
        static async Task Main(string[] args)
        {
            Console.Title = "OmniAssist .NET 4.8 • Company Member Console";
            Console.ForegroundColor = ConsoleColor.Cyan;
            Console.WriteLine("==================================================================");
            Console.WriteLine("  OmniAssist .NET 4.8 • Company Member Live Coaching Console");
            Console.WriteLine("==================================================================");
            Console.ResetColor();

            var hubConnection = new HubConnection("http://localhost:5000/");
            var hubProxy = hubConnection.CreateHubProxy("AssistHub");

            // 1. Receive meeting voice captured from Google Meet
            hubProxy.On<dynamic>("onMeetingVoiceReceived", (payload) =>
            {
                Console.ForegroundColor = ConsoleColor.Yellow;
                Console.WriteLine($"\n[MEET VOICE CAPTURED - {payload.Timestamp}]");
                Console.ForegroundColor = ConsoleColor.White;
                Console.WriteLine($"  {payload.SpeakerName}: \"{payload.Text}\"");
                Console.ResetColor();
                Console.Write("\n[Whisper to User] > ");
            });

            try
            {
                Console.WriteLine("Connecting to Relay Server at http://localhost:5000/signalr...");
                await hubConnection.Start();
                await hubProxy.Invoke("RegisterRole", "company_member", "Sarah Jenkins (Supervisor)");

                Console.ForegroundColor = ConsoleColor.Green;
                Console.WriteLine("✔ Connected successfully as Company Member!");
                Console.WriteLine("✔ Listening for Google Meet / Zoom voice audio...");
                Console.WriteLine("✔ Type any guidance message below to beam prompt to User prompter HUD.");
                Console.WriteLine("✔ Type '/type <text>' to inject remote keystrokes directly into user's PC.");
                Console.WriteLine("✔ Type '/exit' to quit.\n");
                Console.ResetColor();

                while (true)
                {
                    Console.Write("[Whisper / Remote Write] > ");
                    string input = Console.ReadLine();
                    if (string.IsNullOrWhiteSpace(input)) continue;
                    if (input.Equals("/exit", StringComparison.OrdinalIgnoreCase)) break;

                    if (input.StartsWith("/type ", StringComparison.OrdinalIgnoreCase))
                    {
                        string remoteText = input.Substring(6);
                        await hubProxy.Invoke("SendRemoteInput", remoteText, "Active Application");
                        Console.ForegroundColor = ConsoleColor.Magenta;
                        Console.WriteLine($"  → [REMOTE WRITE] Injected keystrokes into User PC: \"{remoteText}\"");
                        Console.ResetColor();
                        continue;
                    }

                    string priority = "normal";
                    string message = input;

                    if (input.StartsWith("/urgent ", StringComparison.OrdinalIgnoreCase))
                    {
                        priority = "urgent";
                        message = input.Substring(8);
                    }
                    else if (input.StartsWith("/highlight ", StringComparison.OrdinalIgnoreCase))
                    {
                        priority = "highlight";
                        message = input.Substring(11);
                    }

                    await hubProxy.Invoke("SendWhisper", "", message, priority);

                    Console.ForegroundColor = ConsoleColor.DarkGray;
                    Console.WriteLine($"  → Beamed ({priority.ToUpper()}) to User HUD.");
                    Console.ResetColor();
                }
            }
            catch (Exception ex)
            {
                Console.ForegroundColor = ConsoleColor.Red;
                Console.WriteLine($"Connection error: {ex.Message}");
                Console.ResetColor();
                Console.WriteLine("Make sure OmniAssist.Server is running first on http://localhost:5000");
                Console.ReadLine();
            }
        }
    }
}
