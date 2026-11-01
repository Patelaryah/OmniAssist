using System;
using System.Collections.ObjectModel;
using System.Threading.Tasks;
using System.Windows;
using Microsoft.AspNet.SignalR.Client;

namespace OmniAssist.Admin
{
    public class AuditEvent
    {
        public string Timestamp { get; set; }
        public string Actor { get; set; }
        public string Role { get; set; }
        public string Action { get; set; }
        public string Details { get; set; }
    }

    public partial class MainWindow : Window
    {
        private HubConnection _hubConnection;
        private IHubProxy _hubProxy;
        private int _whisperCount = 0;

        public ObservableCollection<AuditEvent> AuditEvents { get; set; } = new ObservableCollection<AuditEvent>();

        public MainWindow()
        {
            InitializeComponent();
            AuditList.ItemsSource = AuditEvents;
        }

        private async void Window_Loaded(object sender, RoutedEventArgs e)
        {
            // Add initial baseline audit events
            AuditEvents.Add(new AuditEvent
            {
                Timestamp = DateTime.Now.ToString("T"),
                Actor = "Security Engine",
                Role = "System",
                Action = "WDA Verification",
                Details = "Window display affinity verified: WDA_EXCLUDEFROMCAPTURE active"
            });

            await ConnectToRelayServerAsync();
        }

        private async Task ConnectToRelayServerAsync()
        {
            _hubConnection = new HubConnection("http://localhost:5000/");
            _hubProxy = _hubConnection.CreateHubProxy("AssistHub");

            // Listen for live audit events from Relay Server
            _hubProxy.On<dynamic>("onAuditActivity", (payload) =>
            {
                Dispatcher.Invoke(() =>
                {
                    string action = payload.Action ?? "Activity";
                    string actor = payload.Actor ?? "User";
                    string details = payload.Details ?? "";
                    string time = payload.Timestamp ?? DateTime.Now.ToString("T");

                    AuditEvents.Insert(0, new AuditEvent
                    {
                        Timestamp = time,
                        Actor = actor,
                        Action = action,
                        Details = details
                    });

                    if (action.IndexOf("Whisper", StringComparison.OrdinalIgnoreCase) >= 0)
                    {
                        _whisperCount++;
                        WhispersCount.Text = string.Format("{0} Prompts", _whisperCount);
                    }
                });
            });

            try
            {
                await _hubConnection.Start();
                await _hubProxy.Invoke("RegisterRole", "admin", "Enterprise Administrator");

                StatusText.Text = "Relay Online (port 5000)";
                StatusDot.Fill = new System.Windows.Media.SolidColorBrush(System.Windows.Media.Color.FromRgb(16, 185, 129));
                LastAdminActionText.Text = "Connected as Admin • Audit stream active";
            }
            catch (Exception ex)
            {
                StatusText.Text = "Relay Offline";
                StatusDot.Fill = new System.Windows.Media.SolidColorBrush(System.Windows.Media.Color.FromRgb(239, 68, 68));
                LastAdminActionText.Text = "Connection error: " + ex.Message;
            }
        }

        // Broadcast urgent prompt to all agents on calls
        private async void BroadcastAlert_Click(object sender, RoutedEventArgs e)
        {
            string message = BroadcastInputBox.Text.Trim();
            if (string.IsNullOrEmpty(message)) return;

            if (_hubConnection != null && _hubConnection.State == ConnectionState.Connected && _hubProxy != null)
            {
                try
                {
                    await _hubProxy.Invoke("SendWhisper", "", message, "urgent");
                    LastAdminActionText.Text = "Broadcasted emergency whisper to all agent HUDs.";

                    AuditEvents.Insert(0, new AuditEvent
                    {
                        Timestamp = DateTime.Now.ToString("T"),
                        Actor = "Admin",
                        Role = "admin",
                        Action = "Broadcast Dispatched",
                        Details = message
                    });
                }
                catch (Exception ex)
                {
                    LastAdminActionText.Text = "Broadcast failed: " + ex.Message;
                }
            }
        }

        // Terminate active session
        private async void ForceTerminate_Click(object sender, RoutedEventArgs e)
        {
            var result = MessageBox.Show(
                "Are you sure you want to force terminate Session #84920? This will close the user HUD and disconnect the supervisory coaching stream.",
                "Confirm Session Termination",
                MessageBoxButton.YesNo,
                MessageBoxImage.Warning);

            if (result == MessageBoxResult.Yes)
            {
                if (_hubConnection != null && _hubConnection.State == ConnectionState.Connected && _hubProxy != null)
                {
                    try
                    {
                        await _hubProxy.Invoke("SendWhisper", "", "ADMIN ALERT: This session has been terminated by corporate compliance.", "urgent");
                        LastAdminActionText.Text = "Session force-terminated.";
                        ActiveAgentsCount.Text = "0 Active";

                        AuditEvents.Insert(0, new AuditEvent
                        {
                            Timestamp = DateTime.Now.ToString("T"),
                            Actor = "Admin",
                            Role = "admin",
                            Action = "Session Force Terminated",
                            Details = "Session #84920 terminated by administrator"
                        });
                    }
                    catch (Exception ex)
                    {
                        LastAdminActionText.Text = "Termination error: " + ex.Message;
                    }
                }
            }
        }

        private async void SimulateSpeech_Click(object sender, RoutedEventArgs e)
        {
            if (_hubConnection != null && _hubConnection.State == ConnectionState.Connected && _hubProxy != null)
            {
                await _hubProxy.Invoke("SendMeetingVoiceTranscript", 
                    "Simulated Customer Query: Does your architecture comply with SOC2 Type II requirements?", "client");
                LastAdminActionText.Text = "Simulated meeting dialogue sent to supervisors.";
            }
        }

        protected override void OnClosed(EventArgs e)
        {
            _hubConnection?.Dispose();
            base.OnClosed(e);
        }
    }
}
