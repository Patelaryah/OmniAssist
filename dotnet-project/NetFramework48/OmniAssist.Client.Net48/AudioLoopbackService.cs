using System;
using NAudio.Wave;

namespace OmniAssist.Client
{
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
                        OnAudioChunkCaptured?.Invoke(buffer);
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
                System.Diagnostics.Debug.WriteLine($"WASAPI Loopback Capture error: {ex.Message}");
            }
        }

        public void Stop()
        {
            if (!IsRunning) return;
            _capture?.StopRecording();
            IsRunning = false;
        }

        public void Dispose()
        {
            Stop();
            _capture?.Dispose();
        }
    }
}
