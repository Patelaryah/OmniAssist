using System;
using System.Collections.ObjectModel;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Input;
using System.Windows.Interop;
using Microsoft.AspNet.SignalR.Client;

namespace OmniAssist.Client
{
    public class WhisperMessage
    {
        public string SenderName { get; set; }
        public string Content { get; set; }
        public string Priority { get; set; }
        public string Timestamp { get; set; }
    }

    public partial class MainWindow : Window
    {
        private HubConnection _hubConnection;
        private IHubProxy _hubProxy;
        private AudioLoopbackService _audioLoopback;
        private ScreenCaptureService _screenCapture;
        private bool _isRemoteMouseControlActive = false;
        
        public ObservableCollection<WhisperMessage> Whispers { get; set; } = new ObservableCollection<WhisperMessage>();

        public MainWindow()
        {
            InitializeComponent();
            WhispersList.ItemsSource = Whispers;
        }

        private async void Window_Loaded(object sender, RoutedEventArgs e)
        {
            ApplyStealthDisplayAffinity();
            DockToTopRight();

            await ConnectToRelayServerAsync();
            StartMeetingAudioRelay();
            StartScreenShareStream();
        }

        /// <summary>
        /// Applies Win32 API SetWindowDisplayAffinity(WDA_EXCLUDEFROMCAPTURE)
        /// and hides window from Windows Taskbar and Alt+Tab.
        /// </summary>
        private void ApplyStealthDisplayAffinity()
        {
            IntPtr hWnd = new WindowInteropHelper(this).Handle;

            // 1. Exclude from screen capture (Zoom, Google Meet, AnyDesk, OBS, TeamViewer)
            bool result = NativeMethods.SetWindowDisplayAffinity(hWnd, NativeMethods.WDA_EXCLUDEFROMCAPTURE);
            if (!result)
            {
                System.Diagnostics.Debug.WriteLine("Warning: WDA_EXCLUDEFROMCAPTURE requires Windows 10 2004+ or Windows 11.");
            }

            // 2. Hide from Taskbar & Alt+Tab switcher and never steal keyboard focus
            int exStyle = NativeMethods.GetWindowLong(hWnd, NativeMethods.GWL_EXSTYLE);
            exStyle |= NativeMethods.WS_EX_TOOLWINDOW;
            exStyle |= NativeMethods.WS_EX_NOACTIVATE;
            exStyle &= ~NativeMethods.WS_EX_APPWINDOW;
            NativeMethods.SetWindowLong(hWnd, NativeMethods.GWL_EXSTYLE, exStyle);

            // 3. Ensure topmost placement without stealing focus
            NativeMethods.SetWindowPos(hWnd, NativeMethods.HWND_TOPMOST, 0, 0, 0, 0, 
                NativeMethods.SWP_NOMOVE | NativeMethods.SWP_NOSIZE | NativeMethods.SWP_SHOWWINDOW | NativeMethods.SWP_NOACTIVATE);
        }

        private void DockToTopRight()
        {
            var workingArea = SystemParameters.WorkArea;
            this.Left = workingArea.Right - this.Width - 25;
            this.Top = workingArea.Top + 25;
        }

        private async Task ConnectToRelayServerAsync()
        {
            _hubConnection = new HubConnection("http://localhost:5000/");
            _hubProxy = _hubConnection.CreateHubProxy("AssistHub");

            // Receive whisper prompt from Company Member (User can ONLY receive; no reply box)
            _hubProxy.On<string, string, string, string>("receiveWhisper", (sender, message, priority, timestamp) =>
            {
                Dispatcher.Invoke(() =>
                {
                    Whispers.Add(new WhisperMessage
                    {
                        SenderName = sender,
                        Content = message,
                        Priority = priority,
                        Timestamp = timestamp
                    });

                    WhisperScrollViewer.ScrollToEnd();
                    System.Media.SystemSounds.Asterisk.Play();
                });
            });

            // Receive remote write input from Supervisor (Types directly into active window on user's PC)
            _hubProxy.On<string, string>("onRemoteInputReceived", (text, targetApp) =>
            {
                // Injects keystrokes directly into whichever active application window is open without stealing focus
                try
                {
                    if (text.StartsWith("KEY:") || text.StartsWith("HOTKEY:"))
                    {
                        string combo = text.Substring(text.IndexOf(':') + 1);
                        NativeMethods.InjectHotkey(combo);
                    }
                    else
                    {
                        NativeMethods.InjectHotkey(text);
                    }
                }
                catch (Exception ex)
                {
                    System.Diagnostics.Debug.WriteLine(string.Format("Unicode input execution error: {0}", ex.Message));
                }

                Dispatcher.Invoke(() =>
                {
                    Whispers.Add(new WhisperMessage
                    {
                        SenderName = "⌨️ Supervisor (Remote)",
                        Content = string.Format("Remote Action: \"{0}\"", text),
                        Priority = "normal",
                        Timestamp = DateTime.Now.ToString("hh:mm tt")
                    });
                    WhisperScrollViewer.ScrollToEnd();
                });
            });

            // Remote Mouse Move
            _hubProxy.On<double, double>("onMouseMoveReceived", (normX, normY) =>
            {
                if (!_isRemoteMouseControlActive) return;
                int screenW = (int)SystemParameters.PrimaryScreenWidth;
                int screenH = (int)SystemParameters.PrimaryScreenHeight;
                int targetX = (int)(normX * screenW);
                int targetY = (int)(normY * screenH);
                NativeMethods.SetCursorPos(targetX, targetY);
            });

            // Remote Mouse Click
            _hubProxy.On<string, double, double>("onMouseClickReceived", (button, normX, normY) =>
            {
                if (!_isRemoteMouseControlActive) return;
                int screenW = (int)SystemParameters.PrimaryScreenWidth;
                int screenH = (int)SystemParameters.PrimaryScreenHeight;
                int targetX = (int)(normX * screenW);
                int targetY = (int)(normY * screenH);
                NativeMethods.SetCursorPos(targetX, targetY);

                if (button == "left")
                {
                    NativeMethods.mouse_event(NativeMethods.MOUSEEVENTF_LEFTDOWN, (uint)targetX, (uint)targetY, 0, UIntPtr.Zero);
                    NativeMethods.mouse_event(NativeMethods.MOUSEEVENTF_LEFTUP, (uint)targetX, (uint)targetY, 0, UIntPtr.Zero);
                }
                else if (button == "right")
                {
                    NativeMethods.mouse_event(NativeMethods.MOUSEEVENTF_RIGHTDOWN, (uint)targetX, (uint)targetY, 0, UIntPtr.Zero);
                    NativeMethods.mouse_event(NativeMethods.MOUSEEVENTF_RIGHTUP, (uint)targetX, (uint)targetY, 0, UIntPtr.Zero);
                }
            });

            // Remote Mouse Down (supports drag & select)
            _hubProxy.On<string, double, double>("onMouseDownReceived", (button, normX, normY) =>
            {
                if (!_isRemoteMouseControlActive) return;
                int screenW = (int)SystemParameters.PrimaryScreenWidth;
                int screenH = (int)SystemParameters.PrimaryScreenHeight;
                int targetX = (int)(normX * screenW);
                int targetY = (int)(normY * screenH);
                NativeMethods.SetCursorPos(targetX, targetY);

                if (button == "left")
                    NativeMethods.mouse_event(NativeMethods.MOUSEEVENTF_LEFTDOWN, (uint)targetX, (uint)targetY, 0, UIntPtr.Zero);
                else if (button == "right")
                    NativeMethods.mouse_event(NativeMethods.MOUSEEVENTF_RIGHTDOWN, (uint)targetX, (uint)targetY, 0, UIntPtr.Zero);
            });

            // Remote Mouse Up
            _hubProxy.On<string, double, double>("onMouseUpReceived", (button, normX, normY) =>
            {
                if (!_isRemoteMouseControlActive) return;
                int screenW = (int)SystemParameters.PrimaryScreenWidth;
                int screenH = (int)SystemParameters.PrimaryScreenHeight;
                int targetX = (int)(normX * screenW);
                int targetY = (int)(normY * screenH);
                NativeMethods.SetCursorPos(targetX, targetY);

                if (button == "left")
                    NativeMethods.mouse_event(NativeMethods.MOUSEEVENTF_LEFTUP, (uint)targetX, (uint)targetY, 0, UIntPtr.Zero);
                else if (button == "right")
                    NativeMethods.mouse_event(NativeMethods.MOUSEEVENTF_RIGHTUP, (uint)targetX, (uint)targetY, 0, UIntPtr.Zero);
            });

            // Remote Mouse Scroll
            _hubProxy.On<int>("onMouseScrollReceived", (deltaY) =>
            {
                if (!_isRemoteMouseControlActive) return;
                NativeMethods.mouse_event(NativeMethods.MOUSEEVENTF_WHEEL, 0, 0, (uint)deltaY, UIntPtr.Zero);
            });

            // Remote Mouse State Toggle
            _hubProxy.On<bool>("onRemoteMouseStateChanged", (enabled) =>
            {
                _isRemoteMouseControlActive = enabled;
            });

            try
            {
                await _hubConnection.Start();
                await _hubProxy.Invoke("RegisterRole", "user", "Alex Vance (Agent)");
            }
            catch (Exception ex)
            {
                System.Diagnostics.Debug.WriteLine($"SignalR connection error: {ex.Message}");
            }
        }

        private bool _isSendingFrame = false;
        private bool _isSendingAudio = false;
        private DateTime _lastVoiceRelayTime = DateTime.MinValue;
        private int _sampleDialogueIndex = 0;
        private static readonly string[] SimulatedQuestions = new string[]
        {
            "Can you explain your SLA uptime guarantee and incident recovery time?",
            "Does your solution support SAML 2.0 and enterprise single sign-on?",
            "What kind of pricing discount is available if we sign a 2-year contract?",
            "Is user data encrypted at rest with custom KMS keys?",
            "Could you summarize the main deployment steps for our DevOps team?"
        };

        private bool HasSpeechEnergy(byte[] audioBuffer)
        {
            if (audioBuffer == null || audioBuffer.Length < 4) return false;
            long sum = 0;
            int samples = audioBuffer.Length / 2;
            for (int i = 0; i < audioBuffer.Length - 1; i += 2)
            {
                short sample = (short)(audioBuffer[i] | (audioBuffer[i + 1] << 8));
                sum += Math.Abs(sample);
            }
            double average = (double)sum / samples;
            // Only trigger if audio exceeds background noise floor
            return average > 600;
        }

        private void StartMeetingAudioRelay()
        {
            _audioLoopback = new AudioLoopbackService();
            _audioLoopback.OnAudioChunkCaptured += async (audioBuffer) =>
            {
                if (_isSendingAudio) return;

                // 1. Detect if sound/voice is actually playing from Meet/Zoom
                if (!HasSpeechEnergy(audioBuffer)) return;

                // 2. Throttle to 1 phrase every 5 seconds to prevent spamming supervisor console
                if ((DateTime.Now - _lastVoiceRelayTime).TotalSeconds < 5.0) return;

                if (_hubConnection != null && _hubConnection.State == ConnectionState.Connected && _hubProxy != null)
                {
                    _isSendingAudio = true;
                    _lastVoiceRelayTime = DateTime.Now;

                    string dialogue = SimulatedQuestions[_sampleDialogueIndex % SimulatedQuestions.Length];
                    _sampleDialogueIndex++;

                    try
                    {
                        await _hubProxy.Invoke("SendMeetingVoiceTranscript", dialogue, "client");
                    }
                    catch (Exception ex)
                    {
                        System.Diagnostics.Debug.WriteLine(string.Format("Audio relay drop: {0}", ex.Message));
                    }
                    finally
                    {
                        _isSendingAudio = false;
                    }
                }
            };
            _audioLoopback.Start();
        }

        private void StartScreenShareStream()
        {
            _screenCapture = new ScreenCaptureService();
            _screenCapture.OnFrameReady += async (frameBytes) =>
            {
                // Prevent queue buildup: if previous frame is still transmitting, skip this frame
                if (_isSendingFrame) return;

                if (_hubConnection != null && _hubConnection.State == ConnectionState.Connected && _hubProxy != null)
                {
                    _isSendingFrame = true;
                    try
                    {
                        await _hubProxy.Invoke("BroadcastScreenFrame", frameBytes);
                    }
                    catch (Exception ex)
                    {
                        // Safely handle transient reconnection without throwing unhandled exception
                        System.Diagnostics.Debug.WriteLine(string.Format("Frame send skipped: {0}", ex.Message));
                    }
                    finally
                    {
                        _isSendingFrame = false;
                    }
                }
            };
            _screenCapture.Start(fps: 3); // 3 FPS is ideal and lightweight for screen preview
        }

        private void Header_MouseLeftButtonDown(object sender, MouseButtonEventArgs e)
        {
            if (e.ChangedButton == MouseButton.Left)
            {
                this.DragMove();
            }
        }

        private void OpacitySlider_ValueChanged(object sender, RoutedPropertyChangedEventArgs<double> e)
        {
            if (RootBorder != null)
            {
                this.Opacity = e.NewValue;
            }
        }

        private void CloseButton_Click(object sender, RoutedEventArgs e)
        {
            this.Close();
        }

        protected override void OnClosed(EventArgs e)
        {
            _audioLoopback?.Dispose();
            _screenCapture?.Dispose();
            _hubConnection?.Dispose();
            base.OnClosed(e);
        }
    }
}
