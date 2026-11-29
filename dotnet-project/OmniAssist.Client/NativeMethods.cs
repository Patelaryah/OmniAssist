using System;
using System.Runtime.InteropServices;

namespace OmniAssist.Client
{
    public static class NativeMethods
    {
        // 1. Exclude window from screen capture (Google Meet, Zoom, AnyDesk, OBS, TeamViewer)
        // WDA_EXCLUDEFROMCAPTURE = 0x00000011 (Windows 10 2004+ and Windows 11)
        public const uint WDA_NONE = 0x00000000;
        public const uint WDA_MONITOR = 0x00000001;
        public const uint WDA_EXCLUDEFROMCAPTURE = 0x00000011;

        [DllImport("user32.dll", SetLastError = true)]
        public static extern bool SetWindowDisplayAffinity(IntPtr hWnd, uint dwAffinity);

        // 2. Hide window from Windows Taskbar, Alt+Tab switcher, and prevent stealing focus
        public const int GWL_EXSTYLE = -20;
        public const int WS_EX_TOOLWINDOW = 0x00000080;
        public const int WS_EX_APPWINDOW = 0x00040000;
        public const int WS_EX_NOACTIVATE = 0x08000000;

        [DllImport("user32.dll", SetLastError = true)]
        public static extern int GetWindowLong(IntPtr hWnd, int nIndex);

        [DllImport("user32.dll", SetLastError = true)]
        public static extern int SetWindowLong(IntPtr hWnd, int nIndex, int dwNewLong);

        // 3. Keep Topmost
        public static readonly IntPtr HWND_TOPMOST = new IntPtr(-1);
        public const uint SWP_NOSIZE = 0x0001;
        public const uint SWP_NOMOVE = 0x0002;
        public const uint SWP_SHOWWINDOW = 0x0040;
        public const uint SWP_NOACTIVATE = 0x0010;

        [DllImport("user32.dll", SetLastError = true)]
        public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);

        // 4. Hardware Mouse Cursor Control & Clicking
        public const uint MOUSEEVENTF_LEFTDOWN = 0x0002;
        public const uint MOUSEEVENTF_LEFTUP = 0x0004;
        public const uint MOUSEEVENTF_RIGHTDOWN = 0x0008;
        public const uint MOUSEEVENTF_RIGHTUP = 0x0010;
        public const uint MOUSEEVENTF_MIDDLEDOWN = 0x0020;
        public const uint MOUSEEVENTF_MIDDLEUP = 0x0040;
        public const uint MOUSEEVENTF_WHEEL = 0x0800;

        [DllImport("user32.dll")]
        public static extern bool SetCursorPos(int X, int Y);

        [DllImport("user32.dll")]
        public static extern void mouse_event(uint dwFlags, uint dx, uint dy, uint dwData, UIntPtr dwExtraInfo);

        // 5. Direct Unicode Keystroke Injection (SendInput)
        public const uint INPUT_KEYBOARD = 1;
        public const uint KEYEVENTF_KEYUP = 0x0002;
        public const uint KEYEVENTF_UNICODE = 0x0004;

        [StructLayout(LayoutKind.Sequential)]
        public struct KEYBDINPUT
        {
            public ushort wVk;
            public ushort wScan;
            public uint dwFlags;
            public uint time;
            public IntPtr dwExtraInfo;
        }

        [StructLayout(LayoutKind.Explicit)]
        public struct InputUnion
        {
            [FieldOffset(0)]
            public KEYBDINPUT ki;
        }

        [StructLayout(LayoutKind.Sequential)]
        public struct INPUT
        {
            public uint type;
            public InputUnion u;
        }

        [DllImport("user32.dll", SetLastError = true)]
        public static extern uint SendInput(uint nInputs, INPUT[] pInputs, int cbSize);

        /// <summary>
        /// Sends characters directly into the active foreground window using Win32 SendInput Unicode.
        /// Handles special symbols (+, %, {, }, URLs, spaces, enter) without corrupting.
        /// </summary>
        public static void InjectUnicodeString(string text)
        {
            if (string.IsNullOrEmpty(text)) return;

            foreach (char c in text)
            {
                if (c == '\r') continue;
                if (c == '\n')
                {
                    InjectVirtualKey(0x0D); // VK_RETURN
                    continue;
                }
                if (c == '\b')
                {
                    InjectVirtualKey(0x08); // VK_BACK
                    continue;
                }
                if (c == '\t')
                {
                    InjectVirtualKey(0x09); // VK_TAB
                    continue;
                }

                INPUT[] inputs = new INPUT[2];

                // Key Down
                inputs[0].type = INPUT_KEYBOARD;
                inputs[0].u.ki.wVk = 0;
                inputs[0].u.ki.wScan = (ushort)c;
                inputs[0].u.ki.dwFlags = KEYEVENTF_UNICODE;

                // Key Up
                inputs[1].type = INPUT_KEYBOARD;
                inputs[1].u.ki.wVk = 0;
                inputs[1].u.ki.wScan = (ushort)c;
                inputs[1].u.ki.dwFlags = KEYEVENTF_UNICODE | KEYEVENTF_KEYUP;

                SendInput(2, inputs, Marshal.SizeOf(typeof(INPUT)));
            }
        }

        public static void InjectVirtualKey(ushort vk)
        {
            INPUT[] inputs = new INPUT[2];
            inputs[0].type = INPUT_KEYBOARD;
            inputs[0].u.ki.wVk = vk;

            inputs[1].type = INPUT_KEYBOARD;
            inputs[1].u.ki.wVk = vk;
            inputs[1].u.ki.dwFlags = KEYEVENTF_KEYUP;

            SendInput(2, inputs, Marshal.SizeOf(typeof(INPUT)));
        }

        public static void SendKeyCombo(ushort modifierVk, ushort keyVk)
        {
            INPUT[] inputs = new INPUT[4];
            inputs[0].type = INPUT_KEYBOARD;
            inputs[0].u.ki.wVk = modifierVk;

            inputs[1].type = INPUT_KEYBOARD;
            inputs[1].u.ki.wVk = keyVk;

            inputs[2].type = INPUT_KEYBOARD;
            inputs[2].u.ki.wVk = keyVk;
            inputs[2].u.ki.dwFlags = KEYEVENTF_KEYUP;

            inputs[3].type = INPUT_KEYBOARD;
            inputs[3].u.ki.wVk = modifierVk;
            inputs[3].u.ki.dwFlags = KEYEVENTF_KEYUP;

            SendInput(4, inputs, Marshal.SizeOf(typeof(INPUT)));
        }

        public static void InjectHotkey(string combo)
        {
            if (string.IsNullOrEmpty(combo)) return;
            string upper = combo.Trim().ToUpper();

            switch (upper)
            {
                case "WIN+R":
                    SendKeyCombo(0x5B, 0x52); // LWIN + R
                    break;
                case "WIN+D":
                    SendKeyCombo(0x5B, 0x44); // LWIN + D
                    break;
                case "WIN+E":
                    SendKeyCombo(0x5B, 0x45); // LWIN + E
                    break;
                case "CTRL+C":
                    SendKeyCombo(0x11, 0x43); // CTRL + C
                    break;
                case "CTRL+V":
                    SendKeyCombo(0x11, 0x56); // CTRL + V
                    break;
                case "CTRL+A":
                    SendKeyCombo(0x11, 0x41); // CTRL + A
                    break;
                case "CTRL+Z":
                    SendKeyCombo(0x11, 0x5A); // CTRL + Z
                    break;
                case "CTRL+S":
                    SendKeyCombo(0x11, 0x53); // CTRL + S
                    break;
                case "ALT+TAB":
                    SendKeyCombo(0x12, 0x09); // ALT + TAB
                    break;
                case "ENTER":
                    InjectVirtualKey(0x0D);
                    break;
                case "ESC":
                case "ESCAPE":
                    InjectVirtualKey(0x1B);
                    break;
                case "TAB":
                    InjectVirtualKey(0x09);
                    break;
                case "BACKSPACE":
                    InjectVirtualKey(0x08);
                    break;
                case "DELETE":
                    InjectVirtualKey(0x2E);
                    break;
                case "LEFT":
                case "ARROWLEFT":
                    InjectVirtualKey(0x25);
                    break;
                case "UP":
                case "ARROWUP":
                    InjectVirtualKey(0x26);
                    break;
                case "RIGHT":
                case "ARROWRIGHT":
                    InjectVirtualKey(0x27);
                    break;
                case "DOWN":
                case "ARROWDOWN":
                    InjectVirtualKey(0x28);
                    break;
                default:
                    InjectUnicodeString(combo);
                    break;
            }
        }
    }
}
