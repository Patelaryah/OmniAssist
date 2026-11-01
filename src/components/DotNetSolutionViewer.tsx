import React, { useState } from 'react';
import {
  Code,
  FileCode,
  Copy,
  Check,
  Download,
  Terminal,
  Cpu,
  ShieldCheck,
  X,
  ExternalLink,
  ChevronRight
} from 'lucide-react';

interface DotNetSolutionViewerProps {
  isOpen: boolean;
  onClose: () => void;
}

interface CodeFile {
  name: string;
  path: string;
  description: string;
  content: string;
}

const DOTNET_FILES: CodeFile[] = [
  {
    name: 'NativeMethods.cs',
    path: 'OmniAssist.Client/NativeMethods.cs',
    description: 'Win32 P/Invoke declarations for WDA_EXCLUDEFROMCAPTURE and WS_EX_TOOLWINDOW',
    content: `using System;
using System.Runtime.InteropServices;

namespace OmniAssist.Client
{
    public static class NativeMethods
    {
        // Excludes window from screen capture (Google Meet, Zoom, AnyDesk, OBS, TeamViewer)
        // Supported on Windows 10 Version 2004 (Build 19041) and Windows 11
        public const uint WDA_NONE = 0x00000000;
        public const uint WDA_MONITOR = 0x00000001;
        public const uint WDA_EXCLUDEFROMCAPTURE = 0x00000011;

        [DllImport("user32.dll", SetLastError = true)]
        public static extern bool SetWindowDisplayAffinity(IntPtr hWnd, uint dwAffinity);

        // Win32 Style flags for hiding from Windows Taskbar and Alt+Tab switcher
        public const int GWL_EXSTYLE = -20;
        public const int WS_EX_TOOLWINDOW = 0x00000080;
        public const int WS_EX_APPWINDOW = 0x00040000;

        [DllImport("user32.dll", SetLastError = true)]
        public static extern int GetWindowLong(IntPtr hWnd, int nIndex);

        [DllImport("user32.dll", SetLastError = true)]
        public static extern int SetWindowLong(IntPtr hWnd, int nIndex, int dwNewLong);
    }
}`
  },
  {
    name: 'MainWindow.xaml',
    path: 'OmniAssist.Client/MainWindow.xaml',
    description: 'WPF XAML for floating, borderless, taskbar-hidden HUD overlay (Read-only, user cannot write)',
    content: `<Window x:Class="OmniAssist.Client.MainWindow"
        xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
        xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
        Title="OmniAssist HUD"
        Height="420" Width="380"
        WindowStyle="None"
        AllowsTransparency="True"
        Background="Transparent"
        Topmost="True"
        ShowInTaskbar="False"
        ResizeMode="NoResize"
        Loaded="Window_Loaded">
    
    <!-- Outer glassmorphism container -->
    <Border CornerRadius="16" Background="#EE090D16" BorderBrush="#334155" BorderThickness="1.5" Margin="8">
        <Border.Effect>
            <DropShadowEffect BlurRadius="25" ShadowDepth="4" Opacity="0.6" Color="#000000"/>
        </Border.Effect>
        <Grid Margin="14">
            <Grid.RowDefinitions>
                <RowDefinition Height="Auto"/>
                <RowDefinition Height="Auto"/>
                <RowDefinition Height="*"/>
                <RowDefinition Height="Auto"/>
            </Grid.RowDefinitions>

            <!-- Header with Stealth Status -->
            <DockPanel Grid.Row="0" Margin="0,0,0,10">
                <StackPanel Orientation="Horizontal" DockPanel.Dock="Left">
                    <Ellipse Width="8" Height="8" Fill="#10B981" Margin="0,0,6,0"/>
                    <TextBlock Text="OMNIASSIST HUD" FontWeight="Bold" Foreground="#FFFFFF" FontSize="12"/>
                    <Border Background="#203B82F6" CornerRadius="4" Padding="5,1" Margin="8,0,0,0">
                        <TextBlock Text="READ-ONLY" Foreground="#93C5FD" FontSize="9" FontWeight="SemiBold"/>
                    </Border>
                </StackPanel>
                
                <StackPanel Orientation="Horizontal" DockPanel.Dock="Right" HorizontalAlignment="Right">
                    <TextBlock Text="WDA: ENFORCED" Foreground="#34D399" FontSize="10" FontFamily="Consolas"/>
                </StackPanel>
            </DockPanel>

            <!-- Status Banner: User cannot write back -->
            <Border Grid.Row="1" Background="#15254D" BorderBrush="#2563EB" BorderThickness="1" CornerRadius="8" Padding="10,6" Margin="0,0,0,10">
                <TextBlock Text="🔒 Coach Whisper Stream Active (Read-Only Teleprompter)" 
                           Foreground="#93C5FD" FontSize="11" TextWrapping="Wrap"/>
            </Border>

            <!-- Whispers ItemsControl (No input textbox: User cannot write) -->
            <ScrollViewer Grid.Row="2" VerticalScrollBarVisibility="Auto">
                <ItemsControl x:Name="WhispersList">
                    <ItemsControl.ItemTemplate>
                        <DataTemplate>
                            <Border Background="#1E293B" BorderBrush="#475569" BorderThickness="1" CornerRadius="8" Padding="10" Margin="0,0,0,8">
                                <StackPanel>
                                    <DockPanel Margin="0,0,0,4">
                                        <TextBlock Text="{Binding SenderName}" FontWeight="Bold" Foreground="#60A5FA" FontSize="11"/>
                                        <TextBlock Text="{Binding Timestamp}" Foreground="#94A3B8" FontSize="10" HorizontalAlignment="Right"/>
                                    </DockPanel>
                                    <TextBlock Text="{Binding Content}" Foreground="#F8FAFC" FontSize="12" TextWrapping="Wrap" LineHeight="16"/>
                                </StackPanel>
                            </Border>
                        </DataTemplate>
                    </ItemsControl.ItemTemplate>
                </ItemsControl>
            </ScrollViewer>

            <!-- Bottom Audio / Broadcast Indicator -->
            <DockPanel Grid.Row="3" Margin="0,8,0,0">
                <TextBlock Text="🎙️ Meeting Voice Loopback: Relaying to Member" Foreground="#94A3B8" FontSize="10"/>
                <TextBlock Text="Screen: Shared" Foreground="#34D399" FontSize="10" HorizontalAlignment="Right"/>
            </DockPanel>
        </Grid>
    </Border>
</Window>`
  },
  {
    name: 'MainWindow.xaml.cs',
    path: 'OmniAssist.Client/MainWindow.xaml.cs',
    description: 'Code-behind: applies WDA_EXCLUDEFROMCAPTURE, hides from taskbar, connects to SignalR Hub',
    content: `using System;
using System.Collections.ObjectModel;
using System.Windows;
using System.Windows.Interop;
using Microsoft.AspNetCore.SignalR.Client;

namespace OmniAssist.Client
{
    public partial class MainWindow : Window
    {
        private HubConnection _hubConnection;
        private AudioLoopbackService _audioLoopback;
        public ObservableCollection<WhisperItem> Whispers { get; set; } = new ObservableCollection<WhisperItem>();

        public MainWindow()
        {
            InitializeComponent();
            WhispersList.ItemsSource = Whispers;
        }

        private async void Window_Loaded(object sender, RoutedEventArgs e)
        {
            ApplyStealthAffinity();
            PositionOverlayTopRight();
            await InitializeSignalRAsync();
            StartAudioCapture();
        }

        private void ApplyStealthAffinity()
        {
            IntPtr hWnd = new WindowInteropHelper(this).Handle;

            // 1. Exclude window from Google Meet, Zoom, AnyDesk & OBS screen sharing
            bool affinitySuccess = NativeMethods.SetWindowDisplayAffinity(hWnd, NativeMethods.WDA_EXCLUDEFROMCAPTURE);
            if (!affinitySuccess)
            {
                System.Diagnostics.Debug.WriteLine("Warning: SetWindowDisplayAffinity failed. Ensure Windows 10 2004+.");
            }

            // 2. Hide window from Taskbar and Alt+Tab switcher
            int exStyle = NativeMethods.GetWindowLong(hWnd, NativeMethods.GWL_EXSTYLE);
            exStyle |= NativeMethods.WS_EX_TOOLWINDOW;
            exStyle &= ~NativeMethods.WS_EX_APPWINDOW;
            NativeMethods.SetWindowLong(hWnd, NativeMethods.GWL_EXSTYLE, exStyle);
        }

        private void PositionOverlayTopRight()
        {
            var workingArea = SystemParameters.WorkArea;
            this.Left = workingArea.Right - this.Width - 20;
            this.Top = workingArea.Top + 20;
        }

        private async System.Threading.Tasks.Task InitializeSignalRAsync()
        {
            _hubConnection = new HubConnectionBuilder()
                .WithUrl("https://your-server.company.internal/assistsocket")
                .WithAutomaticReconnect()
                .Build();

            // Receive whisper prompt from Company Member (User only receives, cannot send)
            _hubConnection.On<string, string, string>("ReceiveWhisper", (sender, message, priority) =>
            {
                Dispatcher.Invoke(() =>
                {
                    Whispers.Add(new WhisperItem
                    {
                        SenderName = sender,
                        Content = message,
                        Timestamp = DateTime.Now.ToString("hh:mm tt"),
                        Priority = priority
                    });
                });
            });

            try
            {
                await _hubConnection.StartAsync();
                await _hubConnection.InvokeAsync("RegisterRole", "user", "Alex Vance");
            }
            catch (Exception ex)
            {
                System.Diagnostics.Debug.WriteLine($"SignalR Connection Error: {ex.Message}");
            }
        }

        private void StartAudioCapture()
        {
            // Intercepts Meet/Zoom audio using WASAPI loopback and streams to Company Member
            _audioLoopback = new AudioLoopbackService();
            _audioLoopback.OnAudioChunkCaptured += async (audioBytes) =>
            {
                if (_hubConnection.State == HubConnectionState.Connected)
                {
                    await _hubConnection.InvokeAsync("SendMeetingAudioChunk", audioBytes);
                }
            };
            _audioLoopback.Start();
        }

        protected override void OnClosed(EventArgs e)
        {
            _audioLoopback?.Stop();
            _hubConnection?.DisposeAsync();
            base.OnClosed(e);
        }
    }

    public class WhisperItem
    {
        public string SenderName { get; set; }
        public string Content { get; set; }
        public string Timestamp { get; set; }
        public string Priority { get; set; }
    }
}`
  },
  {
    name: 'AudioLoopbackService.cs',
    path: 'OmniAssist.Client/AudioLoopbackService.cs',
    description: 'NAudio WASAPI Loopback capture to intercept Google Meet / Zoom output without microphone echo',
    content: `using System;
using NAudio.Wave;

namespace OmniAssist.Client
{
    public class AudioLoopbackService
    {
        private WasapiLoopbackCapture _capture;
        public event Action<byte[]> OnAudioChunkCaptured;

        public void Start()
        {
            // Intercepts speaker output directly from OS (Google Meet, Zoom audio output)
            _capture = new WasapiLoopbackCapture();
            _capture.DataAvailable += (s, a) =>
            {
                byte[] buffer = new byte[a.BytesRecorded];
                Array.Copy(a.Buffer, buffer, a.BytesRecorded);
                OnAudioChunkCaptured?.Invoke(buffer);
            };
            _capture.StartRecording();
        }

        public void Stop()
        {
            _capture?.StopRecording();
            _capture?.Dispose();
        }
    }
}`
  },
  {
    name: 'AssistHub.cs',
    path: 'OmniAssist.Server/Hubs/AssistHub.cs',
    description: 'ASP.NET Core SignalR Hub enforcing 3 roles (Admin, Company Member, User)',
    content: `using System.Threading.Tasks;
using Microsoft.AspNetCore.SignalR;

namespace OmniAssist.Server.Hubs
{
    public class AssistHub : Hub
    {
        // 3 Roles: "admin", "company_member", "user"
        public async Task RegisterRole(string role, string name)
        {
            Context.Items["Role"] = role;
            Context.Items["Name"] = name;
            await Groups.AddToGroupAsync(Context.ConnectionId, role);
            
            // Notify Admins of active connection
            await Clients.Group("admin").SendAsync("OnUserActivity", new {
                ConnectionId = Context.ConnectionId,
                Name = name,
                Role = role,
                Action = "Connected to relay channel"
            });
        }

        // Company Member sends private guidance whisper to User HUD
        public async Task SendWhisperToUser(string targetConnectionId, string message, string priority)
        {
            string senderRole = Context.Items["Role"] as string;
            if (senderRole != "company_member" && senderRole != "admin")
            {
                throw new HubException("Unauthorized: Only Company Members or Admins can dispatch whispers.");
            }

            string senderName = Context.Items["Name"] as string ?? "Supervisor";
            await Clients.Client(targetConnectionId).SendAsync("ReceiveWhisper", senderName, message, priority);
        }

        // User automatic relay: Meet audio voice chunk sent to Company Member
        public async Task SendMeetingAudioChunk(byte[] audioBytes)
        {
            // Forward audio to assigned Company Member for real-time transcription
            await Clients.Group("company_member").SendAsync("OnMeetingAudioReceived", Context.ConnectionId, audioBytes);
        }
    }
}`
  },
  {
    name: 'OmniAssist.Client.csproj',
    path: 'OmniAssist.Client/OmniAssist.Client.csproj',
    description: 'Visual Studio 2019 & 2022 Compatible WPF Project (net5.0-windows)',
    content: `<Project Sdk="Microsoft.NET.Sdk">

  <PropertyGroup>
    <OutputType>WinExe</OutputType>
    <TargetFramework>net5.0-windows</TargetFramework>
    <Nullable>enable</Nullable>
    <UseWPF>true</UseWPF>
  </PropertyGroup>

  <ItemGroup>
    <!-- Audio loopback capture from Google Meet / Zoom -->
    <PackageReference Include="NAudio" Version="2.2.1" />
    <!-- SignalR client compatible with Visual Studio 2019 (.NET 5.0) -->
    <PackageReference Include="Microsoft.AspNetCore.SignalR.Client" Version="5.0.17" />
  </ItemGroup>

</Project>`
  }
];

export const DotNetSolutionViewer: React.FC<DotNetSolutionViewerProps> = ({ isOpen, onClose }) => {
  const [selectedFile, setSelectedFile] = useState<CodeFile>(DOTNET_FILES[0]);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(selectedFile.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([selectedFile.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = selectedFile.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-5xl w-full h-[85vh] flex flex-col shadow-2xl relative overflow-hidden">
        {/* Modal Top Bar */}
        <div className="bg-slate-950 px-5 py-3 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
              <Code className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white">Visual Studio 2019 • .NET Framework 4.8 Solution</h2>
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded font-mono border border-emerald-500/30">
                  Zero SDK Dependency
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Native Windows Client with <code className="text-cyan-300">WDA_EXCLUDEFROMCAPTURE</code> & WASAPI Audio Loopback for .NET 4.8
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 flex items-center gap-1.5 transition"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy File'}</span>
            </button>
            <button
              onClick={handleDownload}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium border border-slate-700 flex items-center gap-1.5 transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Main Area: Left file tree, Right code viewer */}
        <div className="flex-1 grid grid-cols-1 md:grid-cols-12 overflow-hidden">
          {/* File Explorer (4 cols) */}
          <div className="md:col-span-4 bg-slate-950/80 border-r border-slate-800 p-3 overflow-y-auto space-y-1">
            <span className="text-[10px] font-semibold uppercase text-slate-500 tracking-wider px-2 py-1 block">
              Solution Files
            </span>
            {DOTNET_FILES.map(file => {
              const isSelected = selectedFile.name === file.name;
              return (
                <button
                  key={file.name}
                  onClick={() => setSelectedFile(file)}
                  className={`w-full text-left p-2.5 rounded-xl text-xs transition flex items-start gap-2.5 ${
                    isSelected
                      ? 'bg-blue-600/20 border border-blue-500/40 text-blue-200 shadow-sm'
                      : 'hover:bg-slate-800/60 text-slate-400 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <FileCode className={`w-4 h-4 mt-0.5 shrink-0 ${isSelected ? 'text-blue-400' : 'text-slate-500'}`} />
                  <div className="overflow-hidden">
                    <p className={`font-semibold truncate ${isSelected ? 'text-white' : 'text-slate-300'}`}>
                      {file.name}
                    </p>
                    <p className="text-[10px] text-slate-500 truncate mt-0.5">{file.description}</p>
                  </div>
                </button>
              );
            })}

            {/* .NET Instructions box */}
            <div className="mt-4 p-3 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-slate-300 space-y-2">
              <span className="font-semibold text-slate-200 flex items-center gap-1">
                <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                Quick Build in Terminal:
              </span>
              <pre className="bg-slate-950 p-2 rounded text-[10px] font-mono text-cyan-300 overflow-x-auto">
{`dotnet new wpf -n OmniAssist.Client
dotnet add package NAudio
dotnet add package Microsoft.AspNetCore.SignalR.Client
dotnet build -c Release`}
              </pre>
            </div>
          </div>

          {/* Code Viewer (8 cols) */}
          <div className="md:col-span-8 flex flex-col bg-slate-900 overflow-hidden">
            {/* File Path Header */}
            <div className="bg-slate-950/50 px-4 py-2 border-b border-slate-800 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 font-mono text-slate-400 text-[11px]">
                <span className="text-blue-400">OmniAssist</span>
                <span>/</span>
                <span className="text-slate-200">{selectedFile.path}</span>
              </div>
              <span className="text-[10px] text-slate-500">{selectedFile.content.split('\n').length} lines</span>
            </div>

            {/* Code Box */}
            <div className="flex-1 p-4 overflow-auto font-mono text-xs leading-relaxed text-slate-300 bg-slate-950 selection:bg-blue-600/40">
              <pre>{selectedFile.content}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
