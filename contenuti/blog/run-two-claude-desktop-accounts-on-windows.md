---
titolo: How to run two Claude desktop accounts side by side on Windows
descr: Open a second Claude desktop app with a different account, next to your main one. Why the usual trick cannot sign in, the free fix, every step, and its limits.
data: 2026-12-08
tema: Guides
---

You can open a second Claude desktop app on Windows with one well-known command. The second window opens, but you cannot sign in to it. It stays on the sign-in screen.

This guide shows why that happens and how a small free tool fixes it, so you can use two Claude accounts at the same time, for example a work account and a personal one. It needs no virtual machine and no second Windows user.

The tool is [claude-desktop-dual-account](https://github.com/MarcoDeliaBot/claude-desktop-dual-account), an MIT project by the author of this site. Every step below follows its README, at commit `06262e9`. It is an unofficial community workaround, not a product of Anthropic.

**In short**

- The known trick, `--user-data-dir`, opens a second window that never signs in.
- The cause is the sign-in link `claude://login/...`. Windows hands it to your main Claude app, which discards it.
- A small PowerShell listener catches that link for 10 minutes and passes it to the second app. You need it only for the first sign-in.
- It worked on two Windows 11 PCs with Google sign-in. On the second PC, a fresh install that followed only the README signed in about 40 seconds after opening the sign-in shortcut, clicks included.
- Not tested: the Microsoft Store package and Apple sign-in. A Claude update could break it.

## Why the second window cannot sign in

Opening a second instance is the easy part:

```
Claude.exe --user-data-dir="%LOCALAPPDATA%\Claude-Second"
```

With Google sign-in, your browser hands the result back to the app through a `claude://login/...` link. When Claude desktop is installed as an MSIX package, Windows opens that link through the package's own protocol registration. That path ignores the registry key under `HKCU\Software\Classes\claude`, so editing the registry does nothing.

The link therefore starts Claude without your `--user-data-dir`. It reaches the main app, and the main app discards it. There is a second trap too: if your browser is already signed in to claude.ai, the sign-in page does not hand anything back to the app.

## What you need

- Windows 10 or 11, with Windows PowerShell 5.1, which is built in.
- Claude desktop installed as an MSIX package, from the Microsoft Store or from the MSIX installer.

To check, open PowerShell and run this command. If it prints a version, you are fine. `SignatureKind` is `Store` for the Microsoft Store and `Developer` for the MSIX installer. If it prints nothing, this tool does not apply.

```
Get-AppxPackage -Name Claude | Select-Object Version, SignatureKind
```

![PowerShell shows Claude 18.35363.2.0 with SignatureKind Developer](/claude-dual-requisito.jpg)

## Step 1: Download the tool

Open the [repository on GitHub](https://github.com/MarcoDeliaBot/claude-desktop-dual-account) and download it, or clone it. If you download the ZIP, the files end up in a folder named `claude-desktop-dual-account-main`.

![The README of claude-desktop-dual-account on GitHub](/claude-dual-readme.jpg)

Read the four scripts in the `scripts` folder before you run them. They are short.

## Step 2: Install the shortcuts

Open PowerShell in the folder that contains `scripts` and run:

```
powershell -ExecutionPolicy Bypass -File .\scripts\Install.ps1
```

It creates two shortcuts, in the Start menu and on the desktop. **Claude 2** opens the second app, and you use it every day. **Claude 2 - Login** opens the second app together with the sign-in listener for 10 minutes, and you use it only to sign in.

You can change the names. We installed a test copy with `-Name "Claude Demo" -ProfileName "Claude-Demo"`, so our screenshots say Claude Demo. The `-NoDesktop` option skips the desktop shortcuts.

![Install.ps1 creates four shortcuts](/claude-dual-install.jpg)

![The new shortcuts in the Start menu](/claude-dual-start.jpg)

## Step 3: Sign out of claude.ai in your browser

In your default browser, sign out of claude.ai. You can sign back in afterwards. If you skip this, the sign-in page sends nothing back to the app.

## Step 4: Sign in to the second app

1. Open **Claude 2 - Login**. A minimized PowerShell window starts listening, and the second Claude window opens.
2. In the second Claude window, click **Continue with Google**. You can recognize it because it sits on the sign-in screen. On the taskbar it shares the same icon as your main Claude app.
3. In the browser, choose the account you want for the second app.
4. When the browser asks to open Claude, confirm.
5. The second window signs in within a few seconds. The listener stops on its own after 10 minutes.

![The second Claude window waits on the sign-in screen](/claude-dual-accesso.jpg)

From then on, just open **Claude 2**. The account stays signed in, in its own profile folder.

## Check that it worked

Two logs tell you. The listener log is `%TEMP%\claude-secondary-login.log`, and it should contain `Forwarded to the secondary instance: claude://login/google-auth`. The second app's log is `main.log` in the `logs` folder of its profile, for example `%LOCALAPPDATA%\Claude-Second\logs\main.log`, and it should show `[oauth] obtained new token` right after.

This is the token line from a second app signed in this way on our test PC. We blurred the account ID.

![The second app's log shows obtained new token](/claude-dual-token.jpg)

If there is no "Forwarded" line, the browser is still signed in to claude.ai, or the 10 minutes are over: open **Claude 2 - Login** again. If there is a "Forwarded" line but no token, the link was old. The README says a sign-in link lasts about 30 minutes and only the latest one works, so click **Continue with Google** again. A few `AbortError` lines may follow the sign-in, and they are harmless.

## Using two windows

Both windows group under the same taskbar icon, because Windows sees them as the same app. The account name in the bottom left tells them apart. If you close the second window with X, Claude keeps running in the notification area: open **Claude 2** again to bring it back.

![A signed-in Claude window, blurred, next to the second app](/claude-dual-affiancate.jpg)

The two apps are independent. Settings, extensions, MCP servers and Claude Code sessions are not shared.

## Limits to know

- It was tested on two Windows 11 PCs with Google sign-in, both with Claude desktop 18.35363 from the MSIX installer (`SignatureKind` Developer). The Microsoft Store package should behave the same, but it has not been tested.
- Apple sign-in should take the same path, but it has not been tested.
- A Claude installation that is not an MSIX package is not supported.
- It relies on app behavior that is not documented, so a Claude update could stop it from working.
- If Anthropic adds account switching to the app, use that instead.

## Remove it

Run the uninstaller with the same names you installed with. Add `-RemoveProfile` to also delete the second account's local data, but close the second app first, from the notification area too.

```
powershell -ExecutionPolicy Bypass -File .\scripts\Uninstall.ps1
```

![Uninstall.ps1 removes the shortcuts, the scripts and the test profile](/claude-dual-uninstall.jpg)

**About this test.** On 8 December 2026 we repeated the install, the requirement check, the second window and the uninstall on a Windows 11 PC with a test profile. We did not repeat the Google sign-in there. The sign-in results come from the author's own runs on two PCs, and the token line above comes from a second app already signed in on the same test PC.

If the tool saved you time, you can [buy the author a coffee](https://github.com/sponsors/MarcoDeliaBot).
