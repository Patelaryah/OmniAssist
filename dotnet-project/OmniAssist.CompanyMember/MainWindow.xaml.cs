using System;
using System.Collections.ObjectModel;
using System.IO;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Input;
using System.Windows.Media.Imaging;
using Microsoft.AspNet.SignalR.Client;

namespace OmniAssist.CompanyMember
{
    public class TranscriptItem
    {
        public string SpeakerName { get; set; }
        public string Text { get; set; }
        public string Timestamp { get; set; }
    }

    public partial class MainWindow : Window
    {
        private HubConnection _hubConnection;
        private IHubProxy _hubProxy;

        public ObservableCollection<TranscriptItem> Transcripts { get; set; } = new ObservableCollection<TranscriptItem>();

        public MainWindow()
        {
            InitializeComponent();
            TranscriptList.ItemsSource = Transcripts;
        }

        private async void Window_Loaded(object sender, RoutedEventArgs e)
        {
            await ConnectToRelayServerAsync();
        }

        private async Task ConnectToRelayServerAsync()
        {
            _hubConnection = new HubConnection("http://localhost:5000/");
            _hubProxy = _hubConnection.CreateHubProxy("AssistHub");

            // 1. Receive live desktop screen mirror frame
            _hubProxy.On<string, byte[]>("onScreenFrameReceived", (connectionId, frameBytes) =>
            {
                Dispatcher.Invoke(() =>
                {
                    try
                    {
                        if (frameBytes != null && frameBytes.Length > 0)
                        {
                            using (var ms = new MemoryStream(frameBytes))
                            {
                                var bitmap = new BitmapImage();
                                bitmap.BeginInit();
                                bitmap.CacheOption = BitmapCacheOption.OnLoad;
                                bitmap.StreamSource = ms;
                                bitmap.EndInit();
                                bitmap.Freeze();

                                ScreenMirrorImage.Source = bitmap;
                                NoStreamPlaceholder.Visibility = Visibility.Collapsed;
                                StreamStatsText.Text = string.Format("Active • {0:N0} bytes • 3 FPS", frameBytes.Length);
                            }
                        }
                    }
                    catch (Exception ex)
                    {
                        System.Diagnostics.Debug.WriteLine("Frame decode error: " + ex.Message);
                    }
                });
            });

            // 2. Receive meeting dialogue from Meet/Zoom
            _hubProxy.On<dynamic>("onMeetingVoiceReceived", (payload) =>
            {
                Dispatcher.Invoke(() =>
                {
                    string speaker = payload.SpeakerName ?? "Customer (Meet Call)";
                    string text = payload.Text ?? "";
                    string time = payload.Timestamp ?? DateTime.Now.ToString("hh:mm tt");

                    Transcripts.Add(new TranscriptItem
                    {
                        SpeakerName = speaker,
                        Text = text,
                        Timestamp = time
                    });

                    TranscriptScrollViewer.ScrollToEnd();
                });
            });

            try
            {
                await _hubConnection.Start();
                await _hubProxy.Invoke("RegisterRole", "company_member", "Sarah Jenkins (Supervisor)");

                StatusText.Text = "Connected to Relay (port 5000)";
                StatusDot.Fill = new System.Windows.Media.SolidColorBrush(System.Windows.Media.Color.FromRgb(16, 185, 129));
                LastActionText.Text = "Connected as Supervisor • Ready to coach";
            }
            catch (Exception ex)
            {
                StatusText.Text = "Relay Disconnected";
                StatusDot.Fill = new System.Windows.Media.SolidColorBrush(System.Windows.Media.Color.FromRgb(239, 68, 68));
                LastActionText.Text = "Could not connect to http://localhost:5000: " + ex.Message;
            }
        }

        private async void SendWhisper_Click(object sender, RoutedEventArgs e)
        {
            await ExecuteSendWhisper();
        }

        private async void WhisperInputBox_PreviewKeyDown(object sender, KeyEventArgs e)
        {
            if (e.Key == Key.Enter && !Keyboard.IsKeyDown(Key.LeftShift))
            {
                e.Handled = true;
                await ExecuteSendWhisper();
            }
        }

        private async Task ExecuteSendWhisper()
        {
            string message = WhisperInputBox.Text.Trim();
            if (string.IsNullOrEmpty(message)) return;

            string priority = "normal";
            if (RadioHighlight.IsChecked == true) priority = "highlight";
            else if (RadioUrgent.IsChecked == true) priority = "urgent";

            if (_hubConnection != null && _hubConnection.State == ConnectionState.Connected && _hubProxy != null)
            {
                try
                {
                    await _hubProxy.Invoke("SendWhisper", "", message, priority);
                    LastActionText.Text = string.Format("Beamed ({0}) prompt: \"{1}\"", priority.ToUpper(), message);
                    WhisperInputBox.Clear();
                }
                catch (Exception ex)
                {
                    LastActionText.Text = "Send failed: " + ex.Message;
                }
            }
            else
            {
                LastActionText.Text = "Not connected to server.";
            }
        }

        // Preset Quick Tactical Prompts
        private void PresetSOC2_Click(object sender, RoutedEventArgs e)
        {
            WhisperInputBox.Text = "Highlight our SOC2 Type II compliance and bring-your-own-key KMS integration.";
            RadioUrgent.IsChecked = true;
        }

        private void PresetDiscount_Click(object sender, RoutedEventArgs e)
        {
            WhisperInputBox.Text = "Mention we can offer a 15% annual contract discount if signed before end of quarter.";
            RadioHighlight.IsChecked = true;
        }

        private void PresetEU_Click(object sender, RoutedEventArgs e)
        {
            WhisperInputBox.Text = "Confirm data never leaves the Frankfurt/Dublin AWS availability zones.";
            RadioNormal.IsChecked = true;
        }

        private void PresetTimeline_Click(object sender, RoutedEventArgs e)
        {
            WhisperInputBox.Text = "Ask who the key stakeholders are for final procurement sign-off by Friday.";
            RadioNormal.IsChecked = true;
        }

        protected override void OnClosed(EventArgs e)
        {
            _hubConnection?.Dispose();
            base.OnClosed(e);
        }
    }
}
