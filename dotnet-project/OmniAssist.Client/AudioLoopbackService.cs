using System;
using NAudio.Wave;

namespace OmniAssist.Client
{
    /// <summary>
    /// Captures system audio output (Google Meet / Zoom meeting voice)
    /// without picking up room microphone echo, and delivers audio buffers.
    /// Compatible with C# 7.3 and all .NET Framework versions.
    /// </summary>
    public class AudioLoopbackService : IDisposable
    {
        private WasapiLoopbackCapture _capture;
        public event Action<byte[]> OnAudioChunkCaptured;
        public bool IsRunning { get; private set; }

        public void Start()
        {
            if (IsRunning) return;

            try
            {
                _capture = new WasapiLoopbackCapture();
                _capture.DataAvailable += (s, a) =>
                {
                    if (a.BytesRecorded > 0)
                    {
                        byte[] buffer = new byte[a.BytesRecorded];
                        Array.Copy(a.Buffer, buffer, a.BytesRecorded);
                        if (OnAudioChunkCaptured != null)
                        {
                            OnAudioChunkCaptured(buffer);
                        }
                    }
                };
                _capture.RecordingStopped += (s, a) =>
                {
                    IsRunning = false;
                };

                _capture.StartRecording();
                IsRunning = true;
            }
            catch (Exception ex)
            {
                System.Diagnostics.Debug.WriteLine(string.Format("WASAPI Loopback Capture error: {0}", ex.Message));
            }
        }

        public void Stop()
        {
            if (!IsRunning) return;
            if (_capture != null)
            {
                _capture.StopRecording();
            }
            IsRunning = false;
        }

        public void Dispose()
        {
            Stop();
            if (_capture != null)
            {
                _capture.Dispose();
            }
        }
    }
}
