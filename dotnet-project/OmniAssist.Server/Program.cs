using System;
using Microsoft.Owin.Hosting;

namespace OmniAssist.Server
{
    class Program
    {
        static void Main(string[] args)
        {
            string url = "http://localhost:5000";

            Console.Title = "OmniAssist .NET 4.8 Relay Server";
            Console.ForegroundColor = ConsoleColor.Cyan;
            Console.WriteLine("==========================================================");
            Console.WriteLine("   OmniAssist .NET Framework 4.8 SignalR Relay Server");
            Console.WriteLine("==========================================================");
            Console.ResetColor();

            try
            {
                using (WebApp.Start<Startup>(url))
                {
                    Console.ForegroundColor = ConsoleColor.Green;
                    Console.WriteLine($"✔ Server running on {url}");
                    Console.WriteLine("✔ SignalR Endpoint: http://localhost:5000/signalr");
                    Console.WriteLine("✔ Ready for Admin, Company Member, and User connections.");
                    Console.ResetColor();
                    Console.WriteLine("\nPress Enter to stop server...");
                    Console.ReadLine();
                }
            }
            catch (Exception ex)
            {
                Console.ForegroundColor = ConsoleColor.Red;
                Console.WriteLine($"Server start error: {ex.Message}");
                Console.ResetColor();
                Console.WriteLine("Tip: If port 5000 is occupied, try running Visual Studio as Administrator.");
                Console.ReadLine();
            }
        }
    }
}
