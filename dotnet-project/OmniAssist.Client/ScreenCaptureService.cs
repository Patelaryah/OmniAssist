using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace OmniAssist.Client
{
    /// <summary>
    /// Captures the primary screen at periodic intervals and compresses to JPEG
    /// to stream to the Company Member supervisor console.
    /// Compatible with C# 7.3 and all .NET Framework versions.
    /// </summary>
    public class ScreenCaptureService : IDisposable
    {
        private CancellationTokenSource _cts;
        public event Action<byte[]> OnFrameReady;
        public bool IsStreaming { get; private set; }

        public void Start(int fps = 10)
        {
            if (IsStreaming) return;
            IsStreaming = true;
            _cts = new CancellationTokenSource();

            var token = _cts.Token;
            int delayMs = 1000 / Math.Max(1, fps);

            Task.Run(async () =>
            {
                while (!token.IsCancellationRequested)
                {
                    try
                    {
                        byte[] frame = CapturePrimaryScreenJpeg();
                        if (frame != null && frame.Length > 0)
                        {
                            if (OnFrameReady != null)
                            {
                                OnFrameReady(frame);
                            }
                        }
                    }
                    catch (Exception ex)
                    {
                        System.Diagnostics.Debug.WriteLine(string.Format("Screen capture error: {0}", ex.Message));
                    }

                    await Task.Delay(delayMs, token);
                }
            }, token);
        }

        private byte[] CapturePrimaryScreenJpeg()
        {
            var bounds = Screen.PrimaryScreen.Bounds;
            // Downscale to 960 width for lightweight, instantaneous socket transmission (~20KB)
            int targetWidth = 960;
            int targetHeight = (bounds.Height * targetWidth) / bounds.Width;

            using (var screenBmp = new Bitmap(bounds.Width, bounds.Height))
            {
                using (var g = Graphics.FromImage(screenBmp))
                {
                    g.CopyFromScreen(Point.Empty, Point.Empty, bounds.Size);
                }

                using (var scaledBmp = new Bitmap(targetWidth, targetHeight))
                {
                    using (var gScaled = Graphics.FromImage(scaledBmp))
                    {
                        gScaled.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.Low;
                        gScaled.DrawImage(screenBmp, 0, 0, targetWidth, targetHeight);
                    }

                    using (var ms = new MemoryStream())
                    {
                        var encoderParameters = new EncoderParameters(1);
                        encoderParameters.Param[0] = new EncoderParameter(Encoder.Quality, 40L);
                        var jpegCodec = GetEncoder(ImageFormat.Jpeg);

                        if (jpegCodec != null)
                        {
                            scaledBmp.Save(ms, jpegCodec, encoderParameters);
                        }
                        else
                        {
                            scaledBmp.Save(ms, ImageFormat.Jpeg);
                        }

                        return ms.ToArray();
                    }
                }
            }
        }

        private ImageCodecInfo GetEncoder(ImageFormat format)
        {
            var codecs = ImageCodecInfo.GetImageEncoders();
            foreach (var codec in codecs)
            {
                if (codec.FormatID == format.Guid)
                {
                    return codec;
                }
            }
            return null;
        }

        public void Stop()
        {
            if (_cts != null)
            {
                _cts.Cancel();
            }
            IsStreaming = false;
        }

        public void Dispose()
        {
            Stop();
            if (_cts != null)
            {
                _cts.Dispose();
            }
        }
    }
}
